// Rolagem de dados: expressões como "d20", "2d6+3" ou "4d8-1", com vantagem/desvantagem no d20.
export type DiceMode = 'normal' | 'vantagem' | 'desvantagem'

export interface Roll {
  expr: string        // texto normalizado, ex.: "2d6+3"
  total: number
  rolls: number[]     // todos os dados jogados
  kept: number[]      // os que contaram (diferente de rolls só com vantagem/desvantagem)
  mod: number
  mode: DiceMode
  sides: number
  crit: 'max' | 'min' | null // só no d20 único: 20 natural / 1 natural
}

// Sorteio justo (sem viés) usando o gerador seguro do navegador
function rnd(sides: number): number {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / sides) * sides
  do { crypto.getRandomValues(buf) } while (buf[0] >= limit)
  return (buf[0] % sides) + 1
}

export const MAX_DICE = 50
export const MAX_SIDES = 1000

export function parseExpr(text: string): { count: number; sides: number; mod: number } | null {
  const m = /^\s*(\d{0,2})\s*d\s*(\d{1,4})\s*(?:([+-])\s*(\d{1,4}))?\s*$/i.exec(text)
  if (!m) return null
  const count = m[1] ? Number(m[1]) : 1
  const sides = Number(m[2])
  const mod = m[3] ? (m[3] === '-' ? -1 : 1) * Number(m[4]) : 0
  if (count < 1 || count > MAX_DICE || sides < 2 || sides > MAX_SIDES) return null
  return { count, sides, mod }
}

export const fmtExpr = (count: number, sides: number, mod: number) =>
  `${count > 1 ? count : ''}d${sides}${mod ? (mod > 0 ? `+${mod}` : `${mod}`) : ''}`

export function roll(count: number, sides: number, mod = 0, mode: DiceMode = 'normal'): Roll {
  // Vantagem/desvantagem só existe para um d20: rola dois e fica com o melhor/pior
  const adv = mode !== 'normal' && sides === 20 && count === 1
  const rolls = Array.from({ length: adv ? 2 : count }, () => rnd(sides))
  const kept = adv ? [mode === 'vantagem' ? Math.max(...rolls) : Math.min(...rolls)] : rolls
  const total = kept.reduce((a, b) => a + b, 0) + mod
  const single = kept.length === 1 && sides === 20
  return {
    expr: fmtExpr(count, sides, mod), total, rolls, kept, mod, sides,
    mode: adv ? mode : 'normal',
    crit: single ? (kept[0] === 20 ? 'max' : kept[0] === 1 ? 'min' : null) : null,
  }
}
