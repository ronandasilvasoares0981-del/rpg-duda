// Aba Dados: rolar e ver o histórico. O mestre vê a mesa toda (ou só as próprias, se preferir).
import { useState } from 'react'
import { useMe, useSheet } from '../store'
import Roller from '../components/Roller'
import RollFeed from '../components/RollFeed'

export default function Dados() {
  const { sheet } = useSheet()
  const me = useMe()
  const [key, setKey] = useState(0)
  const [todas, setTodas] = useState(true)
  const who = sheet.name || sheet.player || (me.master ? 'Mestre' : 'Anônimo')

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-amber-400 sm:text-3xl">🎲 Dados</h1>
      <Roller who={who} onRolled={() => setKey(k => k + 1)} />
      {me.master && (
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" checked={todas} onChange={e => setTodas(e.target.checked)} /> Mostrar as rolagens de toda a mesa
        </label>
      )}
      <RollFeed all={me.master && todas} refreshKey={key} title={me.master && todas ? '📜 Rolagens da mesa' : '📜 Minhas rolagens'} />
    </div>
  )
}
