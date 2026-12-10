// Guarda a ficha inteira e salva sozinha no Supabase 0,8 s depois da última alteração.
// Serve para dois tipos de "dono": a ficha de um player (tabela rpg_fichas) e o NPC do mestre (tabela rpg_npcs).
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { Sheet, defaultSheet, mergeSheet } from './types'

export type Status = 'loading' | 'saved' | 'dirty' | 'saving' | 'error'
export type SheetKind = 'ficha' | 'npc'
interface Ctx {
  sheet: Sheet
  update: (fn: (s: Sheet) => Sheet) => void
  status: Status
  error: string
  loaded: boolean
  kind: SheetKind   // de onde veio esta ficha
  id: string        // id do dono (ficha) ou do NPC
  readOnly: boolean // true: só visualização (ex.: player olhando um NPC compartilhado)
}
const SheetCtx = createContext<Ctx>(null as unknown as Ctx)
export const useSheet = () => useContext(SheetCtx)

// Quem está logado (preenchido pelo Root): usado para saber se mostra recursos de mestre
export const MeCtx = createContext<{ id: string; master: boolean }>({ id: '', master: false })
export const useMe = () => useContext(MeCtx)

// id = dono da ficha (kind 'ficha') ou id do NPC (kind 'npc').
// Sempre filtramos por ele: o mestre enxerga todas as linhas, então não dá para confiar só no RLS.
export function SheetProvider({ kind = 'ficha', id, readOnly = false, children }:
  { kind?: SheetKind; id: string; readOnly?: boolean; children: ReactNode }) {
  const [sheet, setSheet] = useState<Sheet>(defaultSheet)
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const dirty = useRef(false)

  // Carrega a ficha (ou o NPC)
  useEffect(() => {
    const q = kind === 'npc'
      ? supabase.from('rpg_npcs').select('data').eq('id', id).maybeSingle()
      : supabase.from('rpg_fichas').select('data').eq('user_id', id).maybeSingle()
    q.then(({ data, error }) => {
      if (error) { setError(error.message); setStatus('error'); return }
      if (kind === 'npc' && !data) { setError('NPC não encontrado (ou você não tem acesso a ele).'); setStatus('error'); return }
      if (data?.data) setSheet(mergeSheet(data.data as Partial<Sheet>))
      setLoaded(true); setStatus('saved')
    })
  }, [kind, id])

  const update = useCallback((fn: (s: Sheet) => Sheet) => {
    if (readOnly) return
    dirty.current = true
    setStatus('dirty')
    setSheet(fn)
  }, [readOnly])

  // Grava no banco. Ficha própria: cria ou atualiza. Ficha de outro player (mestre) e NPC: só atualiza a linha que já existe.
  const persist = useCallback(async (s: Sheet) => {
    const now = new Date().toISOString()
    if (kind === 'npc') return await supabase.from('rpg_npcs').update({ data: s, updated_at: now }).eq('id', id)
    const { data: { user } } = await supabase.auth.getUser()
    return user!.id === id
      ? await supabase.from('rpg_fichas').upsert({ user_id: id, data: s, updated_at: now })
      : await supabase.from('rpg_fichas').update({ data: s, updated_at: now }).eq('user_id', id)
  }, [kind, id])

  // Salva depois de uma pausa na digitação
  useEffect(() => {
    if (!dirty.current || !loaded) return
    const t = setTimeout(async () => {
      dirty.current = false
      setStatus('saving')
      const { error } = await persist(sheet)
      if (error) { dirty.current = true; setError(error.message); setStatus('error') }
      else if (!dirty.current) setStatus('saved')
    }, 800)
    return () => clearTimeout(t)
  }, [sheet, loaded, persist])

  // Ao sair da ficha (ex.: botão "Voltar" do mestre) com algo ainda pendente, salva na hora
  const latest = useRef(sheet)
  latest.current = sheet
  useEffect(() => () => { if (dirty.current) { dirty.current = false; void persist(latest.current) } }, [persist])

  return <SheetCtx.Provider value={{ sheet, update, status, error, loaded, kind, id, readOnly }}>{children}</SheetCtx.Provider>
}
