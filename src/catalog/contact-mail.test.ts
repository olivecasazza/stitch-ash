import assert from "node:assert/strict";
import test from "node:test";
import { mail } from "../../workers/messages/mail.ts";

const message = { id: "admin-feedback:1:a", kind: "human-admin-feedback", name: "Zoë", email: "zoe@example.com", description: "Is the patch round? ✂", createdAt: "2027-01-01T00:00:00.000Z" };
const parts = (raw: string) => {
  const [head, body] = raw.split("\r\n\r\n");
  return { head: head!.split("\r\n"), text: Buffer.from(body!, "base64").toString("utf8") };
};

test("a message arrives whole, and a reply goes to the person who wrote", () => {
  const { head, text } = parts(mail(message, "no@shop.test", "me@shop.test"));
  assert.ok(head.includes("Reply-To: zoe@example.com"));
  assert.match(text, /Zoë <zoe@example.com>[\s\S]*Is the patch round\? ✂/);
});

test("nobody can add headers of their own", () => {
  const evil = { ...message, name: "x\r\nBcc: a@evil.test", email: "a@evil.test\r\nBcc: b@evil.test", description: "\r\nBcc: c@evil.test" };
  const { head } = parts(mail(evil, "no@shop.test", "me@shop.test"));
  assert.deepEqual(head.filter(h => /bcc|evil/i.test(h)), []);
});
