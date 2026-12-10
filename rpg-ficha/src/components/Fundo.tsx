// Fundo animado (GIF) em todas as telas, com botão fixo para ligar/desligar. A escolha fica salva no navegador.
import { useState } from 'react'

const KEY = 'rpg-duda-fundo'

function inicial(): boolean {
  try {
    const v = localStorage.getItem(KEY)
    if (v !== null) return v === '1'
  } catch { /* sem armazenamento: usa o padrão */ }
  // Sem escolha salva: começa desligado para quem pediu menos movimento no sistema
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function Fundo() {
  const [on, setOn] = useState(inicial)
  const troca = () => {
    setOn(v => {
      try { localStorage.setItem(KEY, v ? '0' : '1') } catch { /* ignora */ }
      return !v
    })
  }
  return (
    <>
      {on && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
          <img src="/fundo.gif" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/45" />
        </div>
      )}
      <button type="button" onClick={troca} aria-pressed={on}
        aria-label={on ? 'Desligar fundo animado' : 'Ligar fundo animado'} title={on ? 'Desligar fundo animado' : 'Ligar fundo animado'}
        className="fixed bottom-3 right-3 z-50 grid h-11 w-11 place-items-center rounded-full border border-purple-500/50 bg-zinc-950/90 text-lg shadow-lg backdrop-blur transition hover:border-amber-400">
        <span className={on ? '' : 'opacity-40 grayscale'}>🌌</span>
      </button>
    </>
  )
}
