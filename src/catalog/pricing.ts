import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";

const status = z.enum(["quoted", "published", "estimate"]);
const line = z.strictObject({ name: z.string(), cost: z.number().nonnegative(), status });
const share = z.number().min(0).max(1);

const RouteSchema = z.strictObject({
  title: z.string(),
  postage: z.strictObject({ cost: z.number().nonnegative(), status }),
  /** Charged to the customer instead of the store's usual rate, for a cheaper way to post it. */
  shippingCharged: z.number().nonnegative().optional(),
  /** The supplier replaces and reships faulty or lost pieces at its own cost. */
  supplierCoversFaults: z.boolean(),
  costs: z.array(line).min(1),
});

export const PricingSchema = z.strictObject({
  target: z.strictObject({ low: z.number().positive(), high: z.number().positive() }),
  order: z.strictObject({
    shippingCharged: z.number().nonnegative(),
    freeShippingFrom: z.number().nonnegative(),
    cardRate: share,
    cardFixed: z.number().nonnegative(),
    salesTax: share,
    chargebackFee: z.number().nonnegative(),
  }),
  losses: z.strictObject({ faulty: share, lost: share, refunded: share, chargeback: share }),
  badCase: z.strictObject({ losses: z.number().min(1), costs: z.number().min(1) }),
  fixed: z.strictObject({ monthly: z.array(line), once: z.array(line) }),
  products: z.record(z.string(), z.strictObject({
    market: z.strictObject({ low: z.number(), high: z.number() }).optional(),
    current: z.string(),
    routes: z.record(z.string(), RouteSchema),
  }).refine(p => p.current in p.routes, "current must name one of the routes")),
});

export type Pricing = z.infer<typeof PricingSchema>;
export type Route = z.infer<typeof RouteSchema>;

export async function loadPricing(file: string): Promise<Pricing> {
  return PricingSchema.parse(parse(await readFile(file, "utf-8")));
}

const sum = (lines: { cost: number }[]) => lines.reduce((total, l) => total + l.cost, 0);

export interface Order {
  /** What the customer pays for postage. */
  shipping: number;
  goods: number;
  postage: number;
  card: number;
  /** Average cost per order of faults, lost parcels, refunds and chargebacks. */
  losses: number;
  profit: number;
  /** Profit over what the order costs after the customer's postage: 0.5 means $15 on a real cost of $10. */
  markup: number;
}

/** One item in one US order, averaged over many. `goods` replaces the route's own cost of goods. */
export function order(p: Pricing, route: Route, price: number, bad = false, goods = sum(route.costs)): Order {
  const { order: o, losses: l } = p;
  const more = bad ? p.badCase.costs : 1, worse = bad ? p.badCase.losses : 1;
  const shipping = price >= o.freeShippingFrom ? 0 : route.shippingCharged ?? o.shippingCharged;
  const paid = price + shipping;
  goods *= more;
  const postage = route.postage.cost * more;
  const card = paid * (1 + o.salesTax) * o.cardRate + o.cardFixed;
  const replaced = route.supplierCoversFaults ? 0 : (l.faulty + l.lost) * (goods + postage);
  const losses = worse * (replaced + l.refunded * paid + l.chargeback * (paid + o.chargebackFee));
  const cost = goods + postage + card + losses;
  return { shipping, goods, postage, card, losses, profit: paid - cost, markup: (paid - cost) / (cost - shipping) };
}

/** The same item added to an order that ships anyway: no postage, no second fixed card fee. */
export function addOn(p: Pricing, route: Route, price: number): Order {
  const alone = { ...p, order: { ...p.order, freeShippingFrom: 0, cardFixed: 0, chargebackFee: 0 } };
  return order(alone, { ...route, postage: { ...route.postage, cost: 0 } }, price);
}

/** To the nearest percent: 49.9% is 50%. */
export const reaches = (markup: number, target: number) => Math.round(markup * 100) >= Math.round(target * 100);

/** Lowest whole-dollar price that reaches the markup. */
export function priceFor(p: Pricing, route: Route, markup: number): number {
  for (let price = 1; price <= 1000; price++) if (reaches(order(p, route, price).markup, markup)) return price;
  throw new Error("no price under $1,000 reaches that profit");
}

/** Target costing: the most the goods may cost, landed and packed, for a price to reach the markup. */
export function goodsFor(p: Pricing, route: Route, price: number, markup: number): number {
  let low = 0, high = price;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (order(p, route, price, false, mid).markup >= markup) low = mid;
    else high = mid;
  }
  return low;
}

export const monthly = (p: Pricing) => sum(p.fixed.monthly);
export const once = (p: Pricing) => sum(p.fixed.once);
export const guesses = (route: Route) => [...route.costs, { ...route.postage, name: "Postage" }].filter(l => l.status === "estimate");
