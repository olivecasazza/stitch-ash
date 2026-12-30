import { decode, type Stroke, type Take } from './letters'
import raw from './treeletters.json'

/** Between rings there is room for the letter and little else: its trees without the crowns and roots past these heights. */
const FOOT = -0.6, TOP = 5.6

/** The stretches of a stroke that stay between them. */
function within(s: Stroke): Stroke[] {
    const kept: Stroke[] = []
    for (let i = 0, from = -1; i <= s.length; i += 4) {
        const inside = i < s.length && s[i + 1]! > FOOT && s[i + 1]! < TOP
        if (inside && from < 0) from = i
        if (inside || from < 0) continue
        if (i - from > 4) kept.push(s.slice(from, i))
        from = -1
    }
    return kept
}

/** Letters left open between bare trees, grown by studio/pen/treefont.py: satin wood, and twigs where the pen has its sweeps. */
export const trees: Record<string, Take[][]> = Object.fromEntries(Object.entries(raw).map(([ch, takes]) => {
    const whole = takes.map(t => ({ heavy: t.h.map(decode), hair: t.f.map(decode) }))
    return [ch, [whole.map(t => ({ heavy: t.heavy.flatMap(within), hair: [] })), whole]]
}))
