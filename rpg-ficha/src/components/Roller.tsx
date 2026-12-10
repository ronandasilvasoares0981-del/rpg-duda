// Rolador de dados: botões rápidos (d4…d100), quantidade, modificador, vantagem/desvantagem e expressão livre.
// Cada rolagem é gravada no histórico (o mestre vê as de todos).
import { FormEvent, useState } from 'react'
import { Dices } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { DiceMode, Roll, parseExpr, roll } from '../lib/dice'
import { Card, btnCls, inputBase, inputCls } from './ui'

const DICE = [4, 6, 8, 10, 12, 20, 100]

export default function Roller({ who, onRolled }: { who: string; onRolled?: () => void }) {
  const [count, setCount] = useState(1)
  const [mod, setMod] = useState(0)
  const [mode, setMode] = useState<DiceMode>('normal')
  const [motivo, setMotivo] = useState('')
  const [expr, setExpr] = useState('')
  const [last, setLast] = useState<Roll | null>(null)
  const [msg, setMsg] = useState('')
  const [n, setN] = useState(0) // muda a cada rolagem para a animação rodar de novo

  const go = async (c: number, sides: number, m: number, md: DiceMode) => {
    const r = roll(c, sides, m, md)
    setLast(r); setN(x => x + 1); setMsg('')
    const { error } = await supabase.from('rpg_rolagens').insert({
      quem: who, motivo: motivo.trim(), expressao: r.expr, total: r.total,
      detalhe: { rolls: r.rolls, kept: r.kept, mod: r.mod, mode: r.mode, crit: r.crit },
    })
    if (error) setMsg(`Rolou, mas não foi salvo no histórico: ${error.message}`)
    onRolled?.()
  }
  const free = (e: FormEvent) => {
    e.preventDefault()
    const p = parseExpr(expr)
    if (!p) { setMsg('Expressão inválida. Exemplos: d20, 2d6+3, 4d8-1 (até 50 dados).'); return }
    void go(p.count, p.sides, p.mod, 'normal')
  }

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 text-2xl font-bold text-amber-400"><Dices /> Rolar dados</h2>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block text-sm text-zinc-400 sm:col-span-2">Motivo (opcional)
          <input className={`${inputCls} mt-1`} placeholder="Ex.: ataque com a espada, teste de Furtividade" maxLength={80} value={motivo} onChange={e => setMotivo(e.target.value)} />
        </label>
        <label className="block text-sm text-zinc-400">Quantidade
          <input type="number" min={1} max={50} inputMode="numeric" className={`${inputCls} mt-1`} value={count} onChange={e => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} />
        </label>
        <label className="block text-sm text-zinc-400">Modificador
          <input type="number" inputMode="numeric" className={`${inputCls} mt-1`} value={mod} onChange={e => setMod(Number(e.target.value) || 0)} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Escolha o dado">
        {DICE.map(s => (
          <button key={s} className={`${btnCls} min-w-[4.25rem] justify-center ${s === 20 ? 'ring-1 ring-amber-400/60' : ''}`} onClick={() => go(count, s, mod, s === 20 ? mode : 'normal')}>d{s}</button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400" role="radiogroup" aria-label="Modo do d20">
        <span>d20:</span>
        {(['normal', 'vantagem', 'desvantagem'] as DiceMode[]).map(m => (
          <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
            className={`rounded-full border px-3 py-1 capitalize transition ${mode === m ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-purple-500/30 hover:bg-zinc-800'}`}>{m}</button>
        ))}
        <span className="text-xs text-zinc-500">(vale só para 1d20)</span>
      </div>

      <form className="flex gap-2" onSubmit={free}>
        <input aria-label="Expressão de dados" className={`${inputBase} w-full`} placeholder="Ou digite: 2d6+3" value={expr} onChange={e => setExpr(e.target.value)} />
        <button type="submit" className={`${btnCls} shrink-0`}>Rolar</button>
      </form>

      {msg && <p className="text-sm text-amber-300" role="status">{msg}</p>}

      {last && (
        <div key={n} className="pop rounded-2xl border border-amber-400/40 bg-zinc-950 p-4 text-center" role="status" aria-live="polite">
          <p className="text-sm text-zinc-400">{who} rolou <b className="text-zinc-200">{last.expr}</b>{motivo.trim() && <> — {motivo.trim()}</>}</p>
          <p className={`my-1 text-6xl font-bold ${last.crit === 'max' ? 'text-green-400' : last.crit === 'min' ? 'text-red-400' : 'text-amber-400'}`}>{last.total}</p>
          <p className="text-sm text-zinc-400">
            {last.mode !== 'normal' && <span className="capitalize">{last.mode}: </span>}
            [{last.rolls.join(', ')}]{last.mod ? ` ${last.mod > 0 ? '+' : ''}${last.mod}` : ''}
          </p>
          {last.crit === 'max' && <p className="mt-1 font-bold text-green-400">✨ 20 natural!</p>}
          {last.crit === 'min' && <p className="mt-1 font-bold text-red-400">💀 1 natural…</p>}
        </div>
      )}
    </Card>
  )
}
