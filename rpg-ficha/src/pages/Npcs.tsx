// Biblioteca de NPCs e Bosses do mestre: criar vários de uma vez, duplicar, compartilhar com players, vida rápida.
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Copy, Eye, EyeOff, Plus, Search, Share2, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { NPC_KINDS, Sheet, kindOf, mergeSheet, vitalOf } from '../types'
import { Bar, Card, Field, FramedImg, btnCls, inputCls } from '../components/ui'
import Topo from '../components/Topo'

export interface NpcRow { id: string; data: Partial<Sheet> | null; shared_with: string[]; updated_at: string }
interface PlayerRow { user_id: string; label: string }

const COLS = 'id, data, shared_with, updated_at'
const ghost = 'inline-flex items-center gap-1 rounded-lg border border-purple-500/40 px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-zinc-800'

// ---------- Janela de compartilhar ----------
function ShareModal({ npcs, onClose, onDone }: { npcs: NpcRow[]; onClose: () => void; onDone: (changes: Record<string, string[]>) => void }) {
  const single = npcs.length === 1
  const [players, setPlayers] = useState<PlayerRow[] | null>(null)
  const [sel, setSel] = useState<Set<string>>(new Set(single ? npcs[0].shared_with : []))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase.from('rpg_fichas').select('user_id, data').then(async ({ data, error }) => {
      if (error) { setErr(error.message); return }
      const { data: { user } } = await supabase.auth.getUser()
      setPlayers((data ?? []).filter(r => r.user_id !== user?.id).map(r => {
        const s = mergeSheet((r.data ?? {}) as Partial<Sheet>)
        return { user_id: r.user_id as string, label: [s.player, s.name && `(${s.name})`].filter(Boolean).join(' ') || 'Player sem nome' }
      }))
    })
  }, [])

  const toggle = (id: string) => setSel(cur => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n })

  // mode: 'set' troca a lista; 'add' soma aos que já veem; 'none' deixa privado
  const apply = async (mode: 'set' | 'add' | 'none') => {
    setBusy(true); setErr('')
    const changes: Record<string, string[]> = {}
    for (const n of npcs) changes[n.id] = mode === 'none' ? [] : mode === 'add' ? [...new Set([...n.shared_with, ...sel])] : [...sel]
    const res = await Promise.all(npcs.map(n => supabase.from('rpg_npcs').update({ shared_with: changes[n.id] }).eq('id', n.id)))
    const bad = res.find(r => r.error)
    setBusy(false)
    if (bad?.error) { setErr(bad.error.message); return }
    onDone(changes); onClose()
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Compartilhar NPC">
      <Card className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-amber-400">👁 Quem pode ver {single ? `“${mergeSheet(npcs[0].data ?? {}).name || 'este NPC'}”` : `${npcs.length} NPCs`}?</h2>
          <button aria-label="Fechar" className="text-zinc-400 hover:text-amber-400" onClick={onClose}><X size={20} /></button>
        </div>
        <p className="text-sm text-zinc-400">Players marcados veem a ficha do NPC em modo <b>somente leitura</b>. Suas notas secretas nunca são compartilhadas.</p>
        {err && <p className="text-sm text-red-300">{err}</p>}
        {!err && players === null && <p className="text-zinc-400">Carregando players…</p>}
        {players && players.length === 0 && <p className="text-zinc-400">Nenhum player com ficha ainda.</p>}
        {players && players.length > 0 && (
          <>
            <button className="text-sm text-amber-300 hover:underline" onClick={() => setSel(sel.size === players.length ? new Set() : new Set(players.map(p => p.user_id)))}>
              {sel.size === players.length ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
            <ul className="space-y-1">
              {players.map(p => (
                <li key={p.user_id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-zinc-800">
                    <input type="checkbox" className="h-4 w-4" checked={sel.has(p.user_id)} onChange={() => toggle(p.user_id)} />
                    <span className="truncate">{p.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {single
            ? <button className={`${btnCls} disabled:opacity-50`} disabled={busy} onClick={() => apply('set')}>Salvar</button>
            : <button className={`${btnCls} disabled:opacity-50`} disabled={busy || sel.size === 0} onClick={() => apply('add')}>Compartilhar com marcados</button>}
          <button className={`${ghost} disabled:opacity-50`} disabled={busy} onClick={() => apply('none')}><EyeOff size={15} />Tornar privado{single ? '' : 's'}</button>
        </div>
      </Card>
    </div>
  )
}

// ---------- Painel de criação ----------
function CriarPanel({ rows, onCreated, onClose }: { rows: NpcRow[]; onCreated: (r: NpcRow[]) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState('npc')
  const [qty, setQty] = useState(1)
  const [hp, setHp] = useState(0)
  const [tpl, setTpl] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const criar = async () => {
    setBusy(true); setErr('')
    const base = tpl ? rows.find(r => r.id === tpl)?.data ?? {} : {}
    const total = Math.min(30, Math.max(1, qty))
    const payload = Array.from({ length: total }, (_, i) => {
      const nm = (name.trim() || (tpl ? mergeSheet(base).name : '') || 'Novo NPC') + (total > 1 ? ` ${i + 1}` : '')
      const data: Partial<Sheet> = { ...mergeSheet(base), name: nm, npcKind: kind }
      if (hp > 0) data.vitals = { ...data.vitals, hp: { cur: hp, max: hp } }
      return { data }
    })
    const { data, error } = await supabase.from('rpg_npcs').insert(payload).select(COLS)
    setBusy(false)
    if (error) { setErr(error.message); return }
    onCreated((data ?? []) as NpcRow[]); onClose()
  }

  return (
    <Card className="space-y-3 border-amber-400/40">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-amber-400">➕ Criar NPCs</h2>
        <button aria-label="Fechar" className="text-zinc-400 hover:text-amber-400" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Nome"><input className={inputCls} placeholder="Ex.: Goblin Arqueiro" value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Tipo">
          <select className={inputCls} value={kind} onChange={e => setKind(e.target.value)}>
            {NPC_KINDS.map(k => <option key={k.id} value={k.id}>{k.icon} {k.label}</option>)}
          </select>
        </Field>
        <Field label="Quantidade (1 a 30)"><input type="number" min={1} max={30} className={inputCls} value={qty} onChange={e => setQty(Number(e.target.value) || 1)} /></Field>
        <Field label="Vida máxima (opcional)"><input type="number" min={0} className={inputCls} placeholder="0" value={hp || ''} onChange={e => setHp(Number(e.target.value) || 0)} /></Field>
      </div>
      <Field label="Começar a partir de">
        <select className={inputCls} value={tpl} onChange={e => { setTpl(e.target.value); const b = rows.find(r => r.id === e.target.value); if (b) setKind(mergeSheet(b.data ?? {}).npcKind || 'npc') }}>
          <option value="">Ficha em branco</option>
          {rows.map(r => <option key={r.id} value={r.id}>Cópia de: {mergeSheet(r.data ?? {}).name || 'NPC sem nome'}</option>)}
        </select>
      </Field>
      <p className="text-xs text-zinc-500">Com quantidade maior que 1, os nomes saem numerados (Goblin 1, Goblin 2…). Cada um vira uma ficha independente.</p>
      {err && <p className="text-sm text-red-300">{err}. Confira se o bloco “NPCs, DADOS E MESA AO VIVO” do <code>supabase.sql</code> foi executado.</p>}
      <button className={`${btnCls} disabled:opacity-50`} disabled={busy} onClick={criar}><Plus size={18} />{busy ? 'Criando…' : `Criar ${Math.min(30, Math.max(1, qty))} ficha${qty > 1 ? 's' : ''}`}</button>
    </Card>
  )
}

// ---------- Tela principal ----------
export function ListaNpcs({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<NpcRow[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState('')
  const [criando, setCriando] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [share, setShare] = useState<NpcRow[] | null>(null)

  useEffect(() => {
    supabase.from('rpg_npcs').select(COLS).order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (error) setErr(error.message); else setRows((data ?? []) as NpcRow[]) })
  }, [])

  const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const all = useMemo(() => (rows ?? []).map(r => ({ ...r, s: mergeSheet(r.data ?? {}) })), [rows])
  const shown = useMemo(() => {
    const k = norm(q.trim())
    return all.filter(r => (!filtro || (r.s.npcKind || 'npc') === filtro) && (!k || norm([r.s.name, r.s.race, r.s.klass].join(' ')).includes(k)))
  }, [all, q, filtro])
  const count = (k: string) => all.filter(r => (r.s.npcKind || 'npc') === k).length

  const toggle = (id: string) => setSel(cur => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const chosen = all.filter(r => sel.has(r.id))

  const patchRow = (id: string, p: Partial<NpcRow>) => setRows(cur => (cur ?? []).map(r => (r.id === id ? { ...r, ...p } : r)))

  // Vida rápida: -5 -1 +1 +5 direto no cartão
  const hp = async (r: NpcRow, delta: number) => {
    const v = vitalOf(mergeSheet(r.data ?? {}), 'hp')
    const cur = Math.max(0, v.max ? Math.min(v.max, v.cur + delta) : v.cur + delta)
    const data = { ...(r.data ?? {}), vitals: { ...(r.data?.vitals ?? {}), hp: { ...v, cur } } }
    patchRow(r.id, { data })
    const { error } = await supabase.from('rpg_npcs').update({ data, updated_at: new Date().toISOString() }).eq('id', r.id)
    if (error) setErr(error.message)
  }

  const duplicar = async (r: NpcRow) => {
    const txt = prompt('Quantas cópias?', '1')
    if (txt === null) return
    const n = Math.min(30, Math.max(1, Math.floor(Number(txt)) || 1))
    const base = mergeSheet(r.data ?? {})
    const payload = Array.from({ length: n }, (_, i) => ({ data: { ...base, name: n > 1 ? `${base.name || 'NPC'} ${i + 2}` : `${base.name || 'NPC'} (cópia)` } }))
    const { data, error } = await supabase.from('rpg_npcs').insert(payload).select(COLS)
    if (error) { setErr(error.message); return }
    setRows(cur => [...((data ?? []) as NpcRow[]), ...(cur ?? [])])
  }

  const excluir = async (ids: string[]) => {
    const nomes = all.filter(r => ids.includes(r.id)).map(r => r.s.name || 'sem nome')
    if (!confirm(ids.length === 1 ? `Excluir “${nomes[0]}” para sempre?` : `Excluir ${ids.length} NPCs para sempre?`)) return
    const { error } = await supabase.from('rpg_npcs').delete().in('id', ids)
    if (error) { setErr(error.message); return }
    setRows(cur => (cur ?? []).filter(r => !ids.includes(r.id)))
    setSel(new Set())
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Topo><button onClick={onBack} className={ghost}><ArrowLeft size={16} />Voltar</button></Topo>
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">🎭 NPCs e Bosses</h1>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input type="search" aria-label="Pesquisar NPCs" placeholder="Pesquisar nome, raça, classe…" value={q} onChange={e => setQ(e.target.value)}
                className="w-full rounded-full border border-purple-500/30 bg-zinc-900 py-2 pl-9 pr-3 text-base text-zinc-100 outline-none transition focus:border-amber-400 sm:text-sm" />
            </div>
            <button className={btnCls} onClick={() => setCriando(v => !v)}><Plus size={18} />Criar NPCs</button>
          </div>
        </div>

        {criando && rows && <CriarPanel rows={rows} onClose={() => setCriando(false)} onCreated={n => setRows(cur => [...n, ...(cur ?? [])])} />}

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
          {[{ id: '', label: 'Todos', icon: '📚' }, ...NPC_KINDS].map(k => (
            <button key={k.id} aria-pressed={filtro === k.id} onClick={() => setFiltro(k.id)}
              className={`rounded-full border px-3 py-1 text-sm transition ${filtro === k.id ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-purple-500/30 text-zinc-300 hover:bg-zinc-900'}`}>
              {k.icon} {k.label} <span className="text-zinc-500">{k.id ? count(k.id) : all.length}</span>
            </button>
          ))}
        </div>

        {sel.size > 0 && (
          <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/50 bg-zinc-950/95 p-3 shadow-lg backdrop-blur" role="toolbar" aria-label="Ações em lote">
            <span className="mr-auto text-sm text-amber-300">{sel.size} selecionado{sel.size > 1 ? 's' : ''}</span>
            <button className={ghost} onClick={() => setSel(new Set(shown.map(r => r.id)))}>Selecionar todos da lista</button>
            <button className={ghost} onClick={() => setShare(chosen)}><Share2 size={15} />Compartilhar</button>
            <button className={`${ghost} hover:text-red-400`} onClick={() => excluir([...sel])}><Trash2 size={15} />Excluir</button>
            <button className={ghost} onClick={() => setSel(new Set())}>Limpar</button>
          </div>
        )}

        {err && <Card><p className="text-red-300">{err}</p><p className="mt-1 text-sm text-zinc-400">Confira se o bloco “NPCs, DADOS E MESA AO VIVO” do <code>supabase.sql</code> foi executado.</p></Card>}
        {!err && rows === null && <p className="text-zinc-400">Carregando NPCs…</p>}
        {rows && shown.length === 0 && (
          <Card><p className="text-zinc-400">{rows.length === 0 ? 'Nenhum NPC ainda. Use “Criar NPCs” — dá para criar vários de uma vez (ex.: 6 goblins).' : 'Nenhum NPC encontrado com esse filtro.'}</p></Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(r => {
            const k = kindOf(r.s.npcKind), v = vitalOf(r.s, 'hp'), on = sel.has(r.id)
            return (
              <div key={r.id} className={`fade space-y-3 rounded-2xl border bg-zinc-900 p-4 transition ${on ? 'border-amber-400' : 'border-purple-500/30'}`}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" aria-label={`Selecionar ${r.s.name || 'NPC'}`} className="mt-1 h-4 w-4 shrink-0" checked={on} onChange={() => toggle(r.id)} />
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onOpen(r.id)}>
                    <FramedImg src={r.s.image} frame={r.s.frame} fallback={k.icon} className="h-24 w-20 shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-bold text-amber-300">{r.s.name || 'Sem nome'}</span>
                      <span className="mt-0.5 inline-block rounded bg-purple-700/40 px-1.5 text-xs text-purple-200">{k.icon} {k.label}</span>
                      <span className="block truncate text-sm text-zinc-300">{[r.s.level ? `Nível ${r.s.level}` : '', r.s.race, r.s.klass].filter(Boolean).join(' • ') || 'Ficha em branco'}</span>
                    </span>
                  </button>
                </div>
                {v.max > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="mr-auto text-sm">❤️ {v.cur} / {v.max}</span>
                      {[-5, -1, 1, 5].map(d => (
                        <button key={d} aria-label={`${d > 0 ? 'Curar' : 'Dano'} ${Math.abs(d)}`} onClick={() => hp(r, d)}
                          className={`h-8 min-w-[2.25rem] rounded-md px-1.5 text-sm text-white transition ${d < 0 ? 'bg-red-800 hover:bg-red-700' : 'bg-green-800 hover:bg-green-700'}`}>{d > 0 ? `+${d}` : d}</button>
                      ))}
                    </div>
                    <Bar value={v.cur} max={v.max} color="bg-red-600" />
                  </div>
                )}
                <div className="flex items-center gap-1 text-sm text-zinc-400">
                  <span className="mr-auto inline-flex items-center gap-1">{r.shared_with.length > 0 ? <><Eye size={14} className="text-green-400" />{r.shared_with.length} player{r.shared_with.length > 1 ? 's' : ''} vê{r.shared_with.length > 1 ? 'em' : ''}</> : <><EyeOff size={14} />Privado</>}</span>
                  <button aria-label="Compartilhar" title="Compartilhar" className="p-2 hover:text-amber-400" onClick={() => setShare([r])}><Share2 size={17} /></button>
                  <button aria-label="Duplicar" title="Duplicar" className="p-2 hover:text-amber-400" onClick={() => duplicar(r)}><Copy size={17} /></button>
                  <button aria-label="Excluir" title="Excluir" className="p-2 hover:text-red-400" onClick={() => excluir([r.id])}><Trash2 size={17} /></button>
                </div>
              </div>
            )
          })}
        </div>
      </main>

      {share && <ShareModal npcs={share} onClose={() => setShare(null)}
        onDone={ch => { setRows(cur => (cur ?? []).map(r => (r.id in ch ? { ...r, shared_with: ch[r.id] } : r))); setSel(new Set()) }} />}
    </div>
  )
}
