// Linhas da tabela rpg_rolagens (histórico de dados)
import { Roll } from './dice'

export interface RollRow {
  id: string; user_id: string; quem: string; motivo: string
  expressao: string; total: number
  detalhe: Partial<Pick<Roll, 'rolls' | 'kept' | 'mod' | 'mode' | 'crit'>>
  created_at: string
}

// Texto curto com os dados: "[3, 5] +2" ou "vantagem [4, 17] → 17 +2"
export function detailText(r: Pick<RollRow, 'detalhe'>): string {
  const d = r.detalhe ?? {}
  const rolls = d.rolls ?? []
  const mod = d.mod ? (d.mod > 0 ? ` +${d.mod}` : ` ${d.mod}`) : ''
  if (d.mode && d.mode !== 'normal') return `${d.mode} [${rolls.join(', ')}] → ${(d.kept ?? [])[0]}${mod}`
  return rolls.length > 1 || mod ? `[${rolls.join(', ')}]${mod}` : ''
}
