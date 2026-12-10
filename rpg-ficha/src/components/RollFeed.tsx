// Histórico de rolagens. all = mesa toda (só faz sentido para o mestre; o banco já filtra pelo que cada um pode ver).
// Atualiza sozinho quando alguém rola (Realtime) e também quando refreshKey muda.
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { RollRow, detailText } from '../lib/rolls'
import { useMe } from '../store'
import { Card } from './ui'

const hora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export default function RollFeed({ all, refreshKey = 0, title = '📜 Histórico de dados' }: { all: boolean; refreshKey?: number; title?: string }) {
  const me = useMe()
  const [rows, setRows] = useState<RollRow[] | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let q = supabase.from('rpg_rolagens').select('*').order('created_at', { ascending: false }).limit(60)
    if (!all) q = q.eq('user_id', me.id)
    q.then(({ data, error }) => { if (error) setErr(error.message); else { setErr(''); setRows((data ?? []) as RollRow[]) } })
  }, [all, me.id, refreshKey])

  // Tempo real: rolagem nova entra no topo da lista
  useEffect(() => {
    const ch = supabase.channel(`rolagens-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rpg_rolagens' }, p => {
        const r = p.new as RollRow
        if (!all && r.user_id !== me.id) return
        setRows(cur => (cur && cur.some(x => x.id === r.id) ? cur : [r, ...(cur ?? [])].slice(0, 60)))
      })
      .subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [all, me.id])

  const limpar = async () => {
    if (!confirm(all ? 'Apagar o histórico de TODA a mesa?' : 'Apagar o seu histórico de dados?')) return
    const q = supabase.from('rpg_rolagens').delete()
    const { error } = await (all ? q.gte('created_at', '1970-01-01') : q.eq('user_id', me.id))
    if (error) setErr(error.message); else setRows([])
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-amber-400">{title}</h2>
        {rows && rows.length > 0 && (
          <button className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-red-400" onClick={limpar}><Trash2 size={15} />Limpar</button>
        )}
      </div>
      {err && <p className="text-sm text-red-300">Não foi possível carregar o histórico: {err}. Confira se o bloco “NPCs, DADOS E MESA AO VIVO” do <code>supabase.sql</code> foi executado.</p>}
      {!err && rows === null && <p className="text-zinc-400">Carregando…</p>}
      {rows && rows.length === 0 && <p className="text-zinc-400">Nenhuma rolagem ainda. Role um dado!</p>}
      <ul className="max-h-[28rem] space-y-1.5 overflow-y-auto pr-1">
        {(rows ?? []).map(r => {
          const crit = r.detalhe?.crit
          return (
            <li key={r.id} className="flex items-center gap-3 rounded-xl border border-purple-500/20 bg-zinc-950 px-3 py-2">
              <span className={`w-14 shrink-0 text-center text-2xl font-bold ${crit === 'max' ? 'text-green-400' : crit === 'min' ? 'text-red-400' : 'text-amber-400'}`}>{r.total}</span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate"><b className="text-zinc-100">{r.quem || 'Alguém'}</b> <span className="text-zinc-400">rolou</span> <span className="text-purple-300">{r.expressao}</span>{r.motivo && <span className="text-zinc-400"> — {r.motivo}</span>}</p>
                <p className="truncate text-xs text-zinc-500">{detailText(r)}{detailText(r) && ' • '}{hora(r.created_at)}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
