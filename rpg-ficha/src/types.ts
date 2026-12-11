// Tudo o que a ficha guarda. Fica em uma única linha (jsonb) por usuário no Supabase.

export interface Entry { id: string; name: string; tag: string; description: string; image?: string; frame?: string } // equipamento, magia ou passiva (image é opcional: fichas antigas não têm)
export interface Ally { id: string; name: string; relation: string; notes: string; image: string; frame?: string }
export interface Chapter { id: string; title: string; text: string }
export interface Element { id: string; name: string }        // elemento do personagem (Fogo, Luz...)
export interface CustomAttr { id: string; label: string; value: number } // atributo criado pelo usuário
export interface Vital { cur: number; max: number }

export interface Sheet {
  image: string                        // foto do personagem (URL pública do Storage)
  frame: string                        // moldura da foto (id de FRAMES; '' = padrão)
  npcKind: string                      // só para NPCs do mestre: npc | boss | inimigo | aliado
  player: string                       // nome de quem joga (diferente do nome do personagem)
  name: string; race: string; klass: string; level: number // klass = classe (class é palavra reservada)
  attrs: Record<string, number>        // Força, Defesa...
  vitals: Record<string, Vital>        // hp, mp, stamina, energy
  damage: number; armor: number
  elements: Element[]; customAttrs: CustomAttr[]
  equipment: Entry[]; spells: Entry[]; passives: Entry[]
  allies: Ally[]
  lore: string; chapters: Chapter[]
}

// Para criar um novo atributo, basta acrescentar uma linha aqui
export const ATTRS = [
  { k: 'forca', label: 'Força' }, { k: 'defesa', label: 'Defesa' },
  { k: 'velocidade', label: 'Velocidade' }, { k: 'inteligencia', label: 'Inteligência' },
  { k: 'carisma', label: 'Carisma' }, { k: 'resistencia', label: 'Resistência' },
  { k: 'pontaria', label: 'Pontaria' }, { k: 'furtividade', label: 'Furtividade' },
] as const

// Barras de status (cor da barra e do botão)
export const VITALS = [
  { k: 'hp', label: 'Vida (HP)', icon: '❤️', bar: 'bg-red-600', btn: 'bg-red-700 hover:bg-red-600' },
  { k: 'mp', label: 'Mana (MP)', icon: '🔮', bar: 'bg-blue-500', btn: 'bg-blue-700 hover:bg-blue-600' },
  { k: 'stamina', label: 'Estamina', icon: '🏃', bar: 'bg-green-500', btn: 'bg-green-700 hover:bg-green-600' },
  { k: 'energy', label: 'Energia', icon: '⚡', bar: 'bg-amber-500', btn: 'bg-amber-700 hover:bg-amber-600' },
] as const

export const defaultSheet = (): Sheet => ({
  image: '', frame: '', npcKind: '', player: '', name: '', race: '', klass: '', level: 0,
  attrs: {}, vitals: {}, damage: 0, armor: 0, elements: [], customAttrs: [],
  equipment: [], spells: [], passives: [], allies: [], lore: '', chapters: [],
})

// Junta o que veio do banco com os valores padrão (protege contra campos que faltam)
export function mergeSheet(d: Partial<Sheet>): Sheet {
  const b = defaultSheet()
  return { ...b, ...d, attrs: { ...b.attrs, ...d.attrs }, vitals: { ...b.vitals, ...d.vitals } }
}

// Molduras de foto (o visual de cada uma está em index.css, classes .frame-*; "swatch" é a bolinha do seletor)
export const FRAMES = [
  { id: '', label: 'Padrão', swatch: 'linear-gradient(135deg,#fbbf24,#fbbf24)', colors: ['#fbbf24', '#7c3aed'] },
  { id: 'ouro', label: 'Ouro', swatch: 'linear-gradient(135deg,#fde68a,#b45309)', colors: ['#fde68a', '#b45309'] },
  { id: 'gotica', label: 'Gótica', swatch: 'linear-gradient(135deg,#a855f7,#3b0764)', colors: ['#a855f7', '#4c1d95'] },
  { id: 'sangue', label: 'Sangue', swatch: 'linear-gradient(135deg,#ef4444,#7f1d1d)', colors: ['#ef4444', '#7f1d1d'] },
  { id: 'arcano', label: 'Arcano', swatch: 'linear-gradient(135deg,#22d3ee,#a855f7)', colors: ['#22d3ee', '#a855f7'] },
  { id: 'pergaminho', label: 'Pergaminho', swatch: 'linear-gradient(135deg,#e7d2a8,#8b6b3d)', colors: ['#e7d2a8', '#8b6b3d'] },
  { id: 'prata', label: 'Prata', swatch: 'linear-gradient(135deg,#f4f4f5,#52525b)', colors: ['#f4f4f5', '#52525b'] },
] as const
export const frameColors = (id?: string) => (FRAMES.find(f => f.id === (id ?? '')) ?? FRAMES[0]).colors

// Tipos de NPC do mestre
export const NPC_KINDS = [
  { id: 'npc', label: 'NPC', icon: '🧑' },
  { id: 'boss', label: 'Boss', icon: '👹' },
  { id: 'inimigo', label: 'Inimigo', icon: '⚔️' },
  { id: 'aliado', label: 'Aliado', icon: '🛡️' },
] as const
export const kindOf = (id: string) => NPC_KINDS.find(k => k.id === id) ?? NPC_KINDS[0]

export const vitalOf = (s: Sheet, k: string): Vital => s.vitals[k] ?? { cur: 0, max: 0 }
export const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` // fallback para páginas sem HTTPS
