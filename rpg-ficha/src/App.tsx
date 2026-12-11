import { useEffect, useState } from 'react'
import { ArrowLeft, Menu } from 'lucide-react'
import { supabase } from './lib/supabase'
import { Status, useSheet } from './store'
import Ficha from './pages/Ficha'
import EntryPage from './pages/EntryPage'
import Aliados from './pages/Aliados'
import Lore from './pages/Lore'
import Dados from './pages/Dados'
import NpcNotas from './pages/NpcNotas'
import NpcsCompartilhados from './pages/NpcsCompartilhados'
import SearchBar, { Hit } from './components/SearchBar'
import PlayerNameGate from './components/PlayerNameGate'
import Banner from './components/Banner'

interface PageProps { onOpenNpc?: (id: string) => void }
interface ShowCtx { kind: 'ficha' | 'npc'; readOnly: boolean; canOpenNpc: boolean }

// Para criar uma nova aba: crie a página em src/pages e adicione uma linha aqui
// (show, opcional, decide em que situação a aba aparece)
const TABS: { id: string; label: string; Page: (p: PageProps) => JSX.Element; show?: (c: ShowCtx) => boolean }[] = [
  { id: 'ficha', label: '📖 Ficha', Page: Ficha },
  { id: 'equip', label: '🛡️ Equipamentos', Page: () => (
    <EntryPage field="equipment" title="Equipamentos" icon="🛡️" tagLabel="Slot" tagHint="Ex.: mão direita, corpo"
      newLabel="Novo equipamento" empty="Nenhum equipamento registrado ainda." withImage imageLabel="Imagem do equipamento" /> ) },
  { id: 'magias', label: '✨ Magias', Page: () => (
    <EntryPage field="spells" title="Magias" icon="✨" tagLabel="Custo" tagHint="Ex.: 20 MP"
      newLabel="Nova magia" empty="Nenhuma magia registrada ainda." /> ) },
  { id: 'passivas', label: '🩶 Passivas', Page: () => (
    <EntryPage field="passives" title="Passivas" icon="🩶" tagLabel="Tipo" tagHint="Ex.: skill única, passiva"
      newLabel="Nova passiva" empty="Nenhuma passiva registrada ainda." /> ) },
  { id: 'aliados', label: '🤝 Aliados', Page: Aliados },
  { id: 'lore', label: '📜 Lore', Page: Lore },
  { id: 'dados', label: '🎲 Dados', Page: Dados, show: c => !c.readOnly },
  { id: 'npcs', label: '🎭 NPCs da mesa', Page: p => <NpcsCompartilhados onOpenNpc={p.onOpenNpc} />, show: c => c.kind === 'ficha' && c.canOpenNpc },
  { id: 'notas', label: '🗝️ Notas do mestre', Page: NpcNotas, show: c => c.kind === 'npc' && !c.readOnly },
]

const STATUS_TEXT: Record<Status, string> = {
  loading: 'Carregando…', saved: 'Salvo na nuvem', dirty: 'Alterações pendentes…', saving: 'Salvando…', error: 'Erro ao salvar',
}

// onBack mostra o botão de voltar (mestre → painel/listas; player → volta da ficha de um NPC)
// doPlayer = o mestre está na ficha de outra pessoa; onOpenNpc (só player) liga a aba de NPCs compartilhados
// initialTab/onTab deixam o Root lembrar a aba ao sair e voltar
export default function App({ onBack, doPlayer, onOpenNpc, initialTab = 'ficha', onTab }:
  { onBack?: () => void; doPlayer?: boolean; onOpenNpc?: (id: string) => void; initialTab?: string; onTab?: (t: string) => void }) {
  const [tab, setTabState] = useState(initialTab)
  const setTab = (t: string) => { setTabState(t); onTab?.(t) }
  const [target, setTarget] = useState<string | undefined>() // item achado na busca, para rolar até ele
  // Menu lateral que abre e fecha (botão de 3 barras). Começa FECHADO em qualquer tela.
  // No computador, se a pessoa abrir, o site lembra dessa escolha nas próximas visitas (chave nova: quem usava a versão
  // anterior, em que o menu começava aberto, volta a ver o menu fechado).
  const MENU_KEY = 'rpg-duda-menu-v2'
  const [menu, setMenu] = useState(() => {
    if (!window.matchMedia('(min-width: 768px)').matches) return false
    try { return localStorage.getItem(MENU_KEY) === '1' } catch { return false }
  })
  const toggleMenu = () => setMenu(v => {
    if (window.matchMedia('(min-width: 768px)').matches) { try { localStorage.setItem(MENU_KEY, v ? '0' : '1') } catch { /* ignora */ } }
    return !v
  })
  const pickTab = (id: string) => { setTab(id); if (!window.matchMedia('(min-width: 768px)').matches) setMenu(false) }
  const { sheet, status, error, loaded, kind, readOnly } = useSheet()
  const tabs = TABS.filter(t => !t.show || t.show({ kind, readOnly, canOpenNpc: !!onOpenNpc }))
  const { Page } = tabs.find(t => t.id === tab) ?? tabs[0]
  const isNpc = kind === 'npc'
  const saveText = readOnly ? 'Somente leitura' : STATUS_TEXT[status]
  const saveDot = readOnly ? 'bg-zinc-500' : status === 'error' ? 'bg-red-500' : status === 'saved' ? 'bg-green-500' : 'bg-amber-400'

  // Esc fecha o menu quando ele cobre a tela (celular)
  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !window.matchMedia('(min-width: 768px)').matches) setMenu(false) }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [menu])

  // Depois de trocar de aba pela busca, rola até o item e o destaca
  useEffect(() => {
    if (!target) return
    const t = setTimeout(() => {
      const el = document.getElementById(target)
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('found'); setTimeout(() => el.classList.remove('found'), 1700) }
      else window.scrollTo({ top: 0, behavior: 'smooth' })
      setTarget(undefined)
    }, 60)
    return () => clearTimeout(t)
  }, [target, tab])
  const goTo = (h: Hit) => { setTab(h.tab); setTarget(h.target) }

  // Se a ficha não carregou (ex.: o SQL ainda não foi executado), não deixa editar para não perder dados
  if (status === 'loading') return <p className="p-8 text-zinc-400">Carregando ficha…</p>
  if (!loaded) return (
    <div className="mx-auto max-w-xl space-y-3 p-8">
      <h1 className="text-2xl font-bold text-amber-400">Não foi possível carregar a ficha</h1>
      <p className="text-red-300">{error}</p>
      <p className="text-zinc-400">Confira se o arquivo <code>supabase.sql</code> foi executado no SQL Editor do Supabase.</p>
    </div>
  )

  // Primeiro acesso: pede o nome do player antes de mostrar a ficha
  if (kind === 'ficha' && !doPlayer && !readOnly && !sheet.player.trim()) return <PlayerNameGate />

  return (
    <div className="flex min-h-screen flex-col">
      {/* Topo: nome do site e barra de pesquisa */}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-purple-500/30 bg-zinc-950/95 px-3 backdrop-blur sm:gap-4 sm:px-4">
        <button onClick={toggleMenu} aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu} aria-controls="menu-lateral"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-purple-500/40 text-zinc-200 transition hover:bg-zinc-900 hover:text-amber-400">
          <Menu size={20} />
        </button>
        {onBack && (
          <button onClick={onBack} aria-label="Voltar"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-purple-500/40 px-3 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900">
            <ArrowLeft size={16} /><span className="hidden sm:inline">Voltar</span>
          </button>
        )}
        <span className="shrink-0 whitespace-nowrap text-lg font-bold tracking-wide text-amber-400 sm:text-xl" aria-label="RPG DUDA">📖<span className="hidden min-[400px]:inline"> RPG DUDA</span></span>
        <SearchBar onGo={goTo} />
        {/* Estado do salvamento sempre visível (antes só aparecia dentro do menu, que no celular fica fechado) */}
        <span role="status" title={saveText} className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-zinc-400">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${saveDot} ${status === 'saving' || status === 'dirty' ? 'animate-pulse' : ''}`} />
          <span className="hidden lg:inline">{saveText}</span><span className="sr-only lg:hidden">{saveText}</span>
        </span>
      </header>
      {status === 'error' && (
        <p className="border-b border-red-500/50 bg-red-500/10 px-4 py-2 text-center text-sm text-red-200" role="alert">
          ⚠️ Não foi possível salvar: {error || 'erro desconhecido'}. O que você digitou continua na tela; tentaremos salvar de novo na próxima alteração.
        </p>
      )}
      {doPlayer && (
        <p className="border-b border-amber-400/40 bg-amber-400/10 px-4 py-2 text-center text-sm text-amber-300" role="status">
          👑 Modo mestre: você está na ficha de <b>{sheet.name || 'player sem nome'}</b>. As alterações são salvas na ficha dele.
        </p>
      )}
      {isNpc && !readOnly && (
        <p className="border-b border-amber-400/40 bg-amber-400/10 px-4 py-2 text-center text-sm text-amber-300" role="status">
          🎭 Editando o NPC <b>{sheet.name || 'sem nome'}</b>. Só você edita; use a lista de NPCs para compartilhar com os players.
        </p>
      )}
      {readOnly && (
        <p className="border-b border-purple-400/40 bg-purple-400/10 px-4 py-2 text-center text-sm text-purple-200" role="status">
          👁 Somente leitura — <b>{sheet.name || 'NPC'}</b> foi compartilhado pelo mestre.
        </p>
      )}
      <div className="flex flex-1 flex-col overflow-x-clip md:flex-row">
      {/* Menu lateral (vira barra horizontal no celular) */}
      {/* Fundo escuro atrás da barra no celular: toque para fechar */}
      <div onClick={() => setMenu(false)} aria-hidden="true"
        className={`fixed inset-x-0 bottom-0 top-16 z-10 bg-black/60 transition-opacity duration-300 md:hidden ${menu ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      {/* Barra lateral: desliza para dentro/fora. No celular fica por cima do conteúdo; no computador empurra o conteúdo. */}
      <nav id="menu-lateral" aria-label="Seções da ficha" {...({ inert: menu ? undefined : '' } as object)}
        className={`fixed bottom-0 left-0 top-16 z-30 flex w-64 max-w-[85vw] flex-col gap-1 overflow-y-auto border-r border-purple-500/30 bg-zinc-950 p-4 transition-all duration-300 ease-out md:sticky md:bottom-auto md:left-auto md:z-auto md:h-[calc(100vh-4rem)] md:w-56 md:max-w-none md:shrink-0 lg:w-64 ${menu ? 'translate-x-0 md:ml-0' : '-translate-x-full shadow-none md:translate-x-0 md:-ml-56 lg:-ml-64'}`}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => pickTab(t.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-left transition ${tab === t.id ? 'bg-purple-700 text-amber-300' : 'text-zinc-400 hover:bg-zinc-900'}`}>
            {t.label}
          </button>
        ))}
        <div className="mt-auto flex flex-col items-start gap-1 pt-4 text-xs">
          <span className={status === 'error' ? 'text-red-400' : 'text-zinc-500'}>{readOnly ? 'Somente leitura' : STATUS_TEXT[status]}</span>
          {status === 'error' && <span className="text-red-300">{error}</span>}
          <button className="text-zinc-400 hover:text-amber-400" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </nav>
      <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 p-3 sm:p-4 md:p-8 xl:max-w-5xl">
        {/* Somente leitura: o fieldset desliga todos os campos e botões da página de uma vez */}
        <Banner className="mb-4" />
        <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0"><Page onOpenNpc={onOpenNpc} /></fieldset>
      </main>
      </div>
    </div>
  )
}
