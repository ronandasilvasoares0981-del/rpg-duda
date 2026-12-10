// Telas do mestre: painel de escolha e lista de fichas dos players
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Crown, Dices, Search, Skull, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Sheet, VITALS, mergeSheet, vitalOf } from '../types'
import { Bar, Card, FramedImg } from '../components/ui'
import Topo from '../components/Topo'
import Banner from '../components/Banner'

// Painel inicial: atalhos para tudo o que o mestre usa
export function Painel({ onOwn, onPlayers, onNpcs, onMesa }: { onOwn: () => void; onPlayers: () => void; onNpcs: () => void; onMesa: () => void }) {
  const [n, setN] = useState<{ players?: number; npcs?: number }>({})
  useEffect(() => {
    const cnt = (t: string) => supabase.from(t).select('*', { count: 'exact', head: true }).then(r => (r.error ? undefined : r.count ?? 0))
    Promise.all([cnt('rpg_fichas'), cnt('rpg_npcs')]).then(([players, npcs]) => setN({ players, npcs }))
  }, [])
  const opt = 'group flex flex-col items-center gap-3 rounded-2xl border border-purple-500/30 bg-zinc-900 p-8 text-center transition hover:border-amber-400 hover:bg-zinc-800'
  const tiles = [
    { onClick: onMesa, Icon: Dices, title: 'Mesa ao vivo', sub: 'Vida dos players e dados da mesa em tempo real', badge: '' },
    { onClick: onPlayers, Icon: Users, title: 'Fichas dos players', sub: 'Ver e editar a ficha de qualquer jogador', badge: n.players === undefined ? '' : `${n.players} ficha${n.players === 1 ? '' : 's'}` },
    { onClick: onNpcs, Icon: Skull, title: 'NPCs e Bosses', sub: 'Criar vários, duplicar e compartilhar com players', badge: n.npcs === undefined ? '' : `${n.npcs} NPC${n.npcs === 1 ? '' : 's'}` },
    { onClick: onOwn, Icon: Crown, title: 'Minha ficha', sub: 'Abrir a ficha do seu personagem', badge: '' },
  ]
  return (
    <div className="flex min-h-screen flex-col">
      <Topo sair />
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-center gap-6 p-4 sm:p-8">
        <Banner />
        <div className="text-center">
          <h1 className="text-3xl font-bold text-amber-400">Painel do Mestre</h1>
          <p className="mt-1 text-zinc-400">O que você quer acessar?</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {tiles.map(t => (
            <button key={t.title} className={opt} onClick={t.onClick}>
              <t.Icon size={40} className="text-amber-400" />
              <span className="text-xl font-bold text-amber-300">{t.title}</span>
              <span className="text-sm text-zinc-400">{t.sub}</span>
              {t.badge && <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs text-amber-300">{t.badge}</span>}
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}

interface Row { user_id: string; updated_at: string; data: Partial<Sheet> | null }

// Lista com todas as fichas (a do próprio mestre também, marcada com "Você"), com busca por player, personagem, raça ou classe (e-mails não são carregados nem exibidos)
export function ListaPlayers({ myId, onBack, onOpen }: { myId: string; onBack: () => void; onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    supabase.from('rpg_fichas').select('user_id, updated_at, data').order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (error) setErr(error.message); else setRows((data ?? []) as Row[]) })
  }, [myId])

  const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const shown = useMemo(() => {
    const k = norm(q.trim())
    return (rows ?? []).map(r => ({ ...r, s: mergeSheet(r.data ?? {}) }))
      .sort((a, b) => Number(b.user_id === myId) - Number(a.user_id === myId)) // a do mestre primeiro
      .filter(r => !k || norm([r.s.player, r.s.name, r.s.race, r.s.klass].join(' ')).includes(k))
  }, [rows, q, myId])

  return (
    <div className="flex min-h-screen flex-col">
      <Topo>
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 px-3 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900">
          <ArrowLeft size={16} />Voltar
        </button>
      </Topo>
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">👥 Fichas dos players</h1>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input type="search" aria-label="Pesquisar players" placeholder="Pesquisar por player, personagem…" value={q} onChange={e => setQ(e.target.value)}
              className="w-full rounded-full border border-purple-500/30 bg-zinc-900 py-2 pl-9 pr-3 text-base text-zinc-100 outline-none transition focus:border-amber-400 sm:text-sm" />
          </div>
        </div>

        {err && <Card><p className="text-red-300">Não foi possível carregar as fichas: {err}</p>
          <p className="mt-1 text-sm text-zinc-400">Confira se o bloco “MODO MESTRE” do <code>supabase.sql</code> foi executado.</p></Card>}
        {!err && rows === null && <p className="text-zinc-400">Carregando fichas…</p>}
        {rows && shown.length === 0 && (
          <Card><p className="text-zinc-400">{rows.length === 0 ? 'Nenhuma ficha criada ainda.' : 'Nenhuma ficha encontrada para essa pesquisa.'}</p></Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(({ user_id, updated_at, s }) => (
            <button key={user_id} onClick={() => onOpen(user_id)}
              className="fade flex items-center gap-4 rounded-2xl border border-purple-500/30 bg-zinc-900 p-4 text-left transition hover:border-amber-400 hover:bg-zinc-800">
              <FramedImg src={s.image} frame={s.frame} className="h-20 w-16 shrink-0" fallback="🙂" />
              <div className="min-w-0">
                <p className="flex items-center gap-2"><span className="truncate text-lg font-bold text-amber-300">{s.name || 'Sem nome'}</span>{user_id === myId && <span className="shrink-0 rounded bg-amber-400/15 px-1.5 text-xs text-amber-300">Você</span>}</p>
                <p className="truncate text-sm text-zinc-300">{[s.level ? `Nível ${s.level}` : '', s.race, s.klass].filter(Boolean).join(' • ') || 'Ficha em branco'}</p>
                <p className="truncate text-sm text-zinc-400">Player: {s.player || '—'}</p>
                {VITALS.slice(0, 2).filter(d => vitalOf(s, d.k).max > 0).map(d => <div key={d.k} className="mt-1" title={`${d.label} ${vitalOf(s, d.k).cur}/${vitalOf(s, d.k).max}`}><Bar value={vitalOf(s, d.k).cur} max={vitalOf(s, d.k).max} color={d.bar} /></div>)}
                <p className="mt-1 text-xs text-zinc-500">Atualizada em {new Date(updated_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</p>
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
