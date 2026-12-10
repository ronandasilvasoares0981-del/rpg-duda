// Mesa ao vivo (mestre): status dos players em tempo real + histórico de dados da mesa + rolador do mestre.
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Sheet, VITALS, mergeSheet, vitalOf } from '../types'
import { Bar, Card, FramedImg } from '../components/ui'
import Topo from '../components/Topo'
import Roller from '../components/Roller'
import RollFeed from '../components/RollFeed'

interface Row { user_id: string; updated_at: string; data: Partial<Sheet> | null }

export default function Mesa({ myId, onBack, onOpen }: { myId: string; onBack: () => void; onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState('')
  const [key, setKey] = useState(0)

  const load = () => supabase.from('rpg_fichas').select('user_id, updated_at, data').order('updated_at', { ascending: false })
    .then(({ data, error }) => { if (error) setErr(error.message); else { setErr(''); setRows((data ?? []) as Row[]) } })
  useEffect(() => { void load() }, [])

  // Tempo real: quando um player altera a ficha, a linha dele é atualizada aqui
  useEffect(() => {
    const ch = supabase.channel(`mesa-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rpg_fichas' }, p => {
        const r = p.new as Row
        if (!r?.user_id) return
        setRows(cur => {
          const rest = (cur ?? []).filter(x => x.user_id !== r.user_id)
          return [r, ...rest]
        })
      }).subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [])

  const party = useMemo(() => (rows ?? []).filter(r => r.user_id !== myId).map(r => ({ ...r, s: mergeSheet(r.data ?? {}) })), [rows, myId])

  return (
    <div className="flex min-h-screen flex-col">
      <Topo>
        <button onClick={() => { void load(); setKey(k => k + 1) }} className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 px-3 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900"><RefreshCw size={15} /><span className="hidden sm:inline">Atualizar</span></button>
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 px-3 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900"><ArrowLeft size={16} />Voltar</button>
      </Topo>
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 p-4 sm:p-8 lg:grid-cols-[3fr_2fr]">
        <section className="space-y-4">
          <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">🎲 Mesa ao vivo</h1>
          {err && <Card><p className="text-red-300">{err}</p></Card>}
          {!err && rows === null && <p className="text-zinc-400">Carregando…</p>}
          {rows && party.length === 0 && <Card><p className="text-zinc-400">Nenhum player com ficha ainda.</p></Card>}
          <div className="grid gap-3 sm:grid-cols-2">
            {party.map(({ user_id, s }) => (
              <button key={user_id} onClick={() => onOpen(user_id)} className="fade space-y-2 rounded-2xl border border-purple-500/30 bg-zinc-900 p-3 text-left transition hover:border-amber-400">
                <span className="flex items-center gap-3">
                  <FramedImg src={s.image} frame={s.frame} className="h-16 w-14 shrink-0" fallback="🙂" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-amber-300">{s.name || 'Sem nome'}</span>
                    <span className="block truncate text-sm text-zinc-400">{s.player || '—'}{s.klass && ` • ${s.klass}`}</span>
                  </span>
                </span>
                {VITALS.filter(d => vitalOf(s, d.k).max > 0).map(d => {
                  const v = vitalOf(s, d.k)
                  return (
                    <span key={d.k} className="block">
                      <span className="flex justify-between text-xs text-zinc-300"><span>{d.icon} {d.label}</span><span>{v.cur} / {v.max}</span></span>
                      <Bar value={v.cur} max={v.max} color={d.bar} />
                    </span>
                  )
                })}
              </button>
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <Roller who="Mestre" onRolled={() => setKey(k => k + 1)} />
          <RollFeed all refreshKey={key} title="📜 Rolagens da mesa" />
        </section>
      </main>
    </div>
  )
}
