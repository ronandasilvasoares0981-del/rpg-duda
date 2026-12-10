// Aba só do mestre dentro da ficha de um NPC: notas secretas (ficam em tabela à parte, nunca vão para os players)
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSheet } from '../store'
import { Card, Txt } from '../components/ui'

export default function NpcNotas() {
  const { id } = useSheet()
  const [text, setText] = useState('')
  const [state, setState] = useState<'loading' | 'ok' | 'dirty' | 'saving' | 'error'>('loading')
  const [err, setErr] = useState('')
  const dirty = useRef(false)
  const latest = useRef('')
  latest.current = text

  useEffect(() => {
    supabase.from('rpg_npc_notas').select('notas').eq('npc_id', id).maybeSingle().then(({ data, error }) => {
      if (error) { setErr(error.message); setState('error'); return }
      setText(data?.notas ?? ''); setState('ok')
    })
  }, [id])

  const save = async (t: string) => {
    const { error } = await supabase.from('rpg_npc_notas').upsert({ npc_id: id, notas: t, updated_at: new Date().toISOString() })
    return error
  }

  useEffect(() => {
    if (!dirty.current) return
    const t = setTimeout(async () => {
      dirty.current = false; setState('saving')
      const error = await save(text)
      if (error) { dirty.current = true; setErr(error.message); setState('error') } else if (!dirty.current) setState('ok')
    }, 800)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  // Ao trocar de aba com algo pendente, salva na hora
  useEffect(() => () => { if (dirty.current) { dirty.current = false; void save(latest.current) } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return (
    <Card className="space-y-3">
      <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">🗝️ Notas do mestre</h1>
      <p className="text-sm text-zinc-400">Segredos, táticas, motivações e ganchos de história. <b>Só você vê</b> — mesmo que este NPC esteja compartilhado com players.</p>
      {state === 'error' && <p className="text-sm text-red-300">{err}. Confira se o bloco “NPCs, DADOS E MESA AO VIVO” do <code>supabase.sql</code> foi executado.</p>}
      {state === 'loading' ? <p className="text-zinc-400">Carregando…</p> : (
        <Txt label="Anotações secretas" area rows={16} placeholder="Ex.: trai o grupo no capítulo 3; fraco contra fogo; carrega a chave da cripta…"
          value={text} onChange={v => { dirty.current = true; setState('dirty'); setText(v) }} />
      )}
      <p className="text-xs text-zinc-500">{state === 'saving' ? 'Salvando…' : state === 'dirty' ? 'Alterações pendentes…' : state === 'ok' ? 'Salvo' : ''}</p>
    </Card>
  )
}
