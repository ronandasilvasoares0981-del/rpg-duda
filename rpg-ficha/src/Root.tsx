// Decide o que mostrar depois do login:
//  - player comum: vai direto para a própria ficha (e, se o mestre compartilhar NPCs, pode abri-los só para leitura)
//  - mestre: painel com Mesa ao vivo, Fichas dos players, NPCs e Bosses e a própria ficha
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { MeCtx, SheetProvider } from './store'
import App from './App'
import { ListaPlayers, Painel } from './pages/Mestre'
import { ListaNpcs } from './pages/Npcs'
import Mesa from './pages/Mesa'

type View =
  | { k: 'painel' }
  | { k: 'players' }
  | { k: 'own' }
  | { k: 'player'; id: string; from: 'players' | 'mesa' }
  | { k: 'npcs' }
  | { k: 'npc'; id: string }
  | { k: 'mesa' }

export default function Root() {
  const [me, setMe] = useState<{ id: string; master: boolean } | null>(null)
  const [view, setView] = useState<View>({ k: 'painel' })
  // Player: guarda a aba para voltar nela depois de olhar um NPC
  const [tab, setTab] = useState('ficha')
  const [npcView, setNpcView] = useState<string | null>(null)

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      // Se a tabela de mestres não existir ainda (SQL não rodado) ou der erro, trata como player comum
      const { data, error } = await supabase.from('rpg_mestres').select('user_id').eq('user_id', user.id).maybeSingle()
      setMe({ id: user.id, master: !error && !!data })
    })()
  }, [])

  if (!me) return <p className="p-8 text-zinc-400">Carregando…</p>

  // ----- Player comum -----
  if (!me.master) {
    return (
      <MeCtx.Provider value={me}>
        {npcView
          ? <SheetProvider key={npcView} kind="npc" id={npcView} readOnly><App onBack={() => setNpcView(null)} /></SheetProvider>
          : <SheetProvider id={me.id}><App initialTab={tab} onTab={setTab} onOpenNpc={setNpcView} /></SheetProvider>}
      </MeCtx.Provider>
    )
  }

  // ----- Mestre -----
  const painel = () => setView({ k: 'painel' })
  const screen = (() => {
    switch (view.k) {
      case 'painel': return <Painel onOwn={() => setView({ k: 'own' })} onPlayers={() => setView({ k: 'players' })} onNpcs={() => setView({ k: 'npcs' })} onMesa={() => setView({ k: 'mesa' })} />
      case 'players': return <ListaPlayers myId={me.id} onBack={painel} onOpen={id => setView({ k: 'player', id, from: 'players' })} />
      case 'mesa': return <Mesa myId={me.id} onBack={painel} onOpen={id => setView({ k: 'player', id, from: 'mesa' })} />
      case 'npcs': return <ListaNpcs onBack={painel} onOpen={id => setView({ k: 'npc', id })} />
      case 'own': return <SheetProvider key={me.id} id={me.id}><App onBack={painel} /></SheetProvider>
      // Da ficha aberta (de um player), voltar leva à tela de onde veio
      case 'player': return <SheetProvider key={view.id} id={view.id}><App doPlayer={view.id !== me.id} onBack={() => setView({ k: view.from })} /></SheetProvider>
      case 'npc': return <SheetProvider key={view.id} kind="npc" id={view.id}><App onBack={() => setView({ k: 'npcs' })} /></SheetProvider>
    }
  })()
  return <MeCtx.Provider value={me}>{screen}</MeCtx.Provider>
}
