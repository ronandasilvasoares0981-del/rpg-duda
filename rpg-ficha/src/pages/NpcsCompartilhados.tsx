// Aba do player: NPCs que o mestre compartilhou (somente leitura)
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Sheet, kindOf, mergeSheet, vitalOf } from '../types'
import { Bar, Card, FramedImg } from '../components/ui'

interface Row { id: string; data: Partial<Sheet> | null; updated_at: string }

export default function NpcsCompartilhados({ onOpenNpc }: { onOpenNpc?: (id: string) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.from('rpg_npcs').select('id, data, updated_at').order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (error) setErr(error.message); else setRows((data ?? []) as Row[]) })
  }, [])
  const list = useMemo(() => (rows ?? []).map(r => ({ id: r.id, s: mergeSheet(r.data ?? {}) })), [rows])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">🎭 NPCs da mesa</h1>
      <p className="text-sm text-zinc-400">Personagens que o mestre mostrou para você. Toque em um para ver a ficha.</p>
      {err && <Card><p className="text-red-300">{err}</p></Card>}
      {!err && rows === null && <p className="text-zinc-400">Carregando…</p>}
      {rows && rows.length === 0 && <Card><p className="text-zinc-400">O mestre ainda não compartilhou nenhum NPC com você.</p></Card>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ id, s }) => {
          const k = kindOf(s.npcKind), v = vitalOf(s, 'hp')
          return (
            <button key={id} onClick={() => onOpenNpc?.(id)}
              className="fade space-y-3 rounded-2xl border border-purple-500/30 bg-zinc-900 p-4 text-left transition hover:border-amber-400 hover:bg-zinc-800">
              <div className="flex items-center gap-3">
                <FramedImg src={s.image} frame={s.frame} fallback={k.icon} className="h-24 w-20 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-amber-300">{s.name || 'Sem nome'}</p>
                  <span className="inline-block rounded bg-purple-700/40 px-1.5 text-xs text-purple-200">{k.icon} {k.label}</span>
                  <p className="truncate text-sm text-zinc-300">{[s.race, s.klass].filter(Boolean).join(' • ')}</p>
                </div>
              </div>
              {v.max > 0 && <div className="space-y-1"><p className="text-sm">❤️ {v.cur} / {v.max}</p><Bar value={v.cur} max={v.max} color="bg-red-600" /></div>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
