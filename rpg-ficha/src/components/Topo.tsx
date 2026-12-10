import { ReactNode } from 'react'
import { supabase } from '../lib/supabase'

// Barra de cima das telas do mestre (painel, listas, mesa)
export default function Topo({ children, sair }: { children?: ReactNode; sair?: boolean }) {
  return (
    <header className="flex h-16 items-center gap-3 border-b border-purple-500/30 bg-zinc-950 px-4">
      <span className="text-lg font-bold tracking-wide text-amber-400 sm:text-xl">📖 RPG DUDA</span>
      <span className="rounded bg-amber-400/15 px-2 py-0.5 text-xs text-amber-300">👑 Mestre</span>
      <div className="ml-auto flex items-center gap-3">
        {children}
        {sair && <button className="text-sm text-zinc-400 hover:text-amber-400" onClick={() => supabase.auth.signOut()}>Sair</button>}
      </div>
    </header>
  )
}
