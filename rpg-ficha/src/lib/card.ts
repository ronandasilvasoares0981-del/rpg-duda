// Cartão do personagem em PNG (foto com a moldura escolhida, nome, classe e barras de status).
// Desenhado direto num <canvas>, sem bibliotecas extras.
import { Sheet, VITALS, frameColors, vitalOf } from '../types'

const W = 720, H = 1080
const BAR_COLORS: Record<string, string> = { hp: '#dc2626', mp: '#3b82f6', stamina: '#22c55e', energy: '#f59e0b' }

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    if (!src) return res(null)
    const im = new Image()
    im.crossOrigin = 'anonymous' // o Storage do Supabase libera; sem isso o canvas ficaria "sujo" e não exportaria
    im.onload = () => res(im)
    im.onerror = () => res(null)
    im.src = src
  })
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath()
}

// Reduz a fonte até o texto caber na largura
function fit(c: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight = 'bold') {
  let s = size
  do { c.font = `${weight} ${s}px Georgia, serif`; s -= 2 } while (c.measureText(text).width > maxW && s > 18)
}

export async function drawCard(sheet: Sheet, subtitle?: string): Promise<Blob> {
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  const [c1, c2] = frameColors(sheet.frame)

  // fundo + borda externa em degradê
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b1530'); bg.addColorStop(1, '#09090b')
  c.fillStyle = bg; c.fillRect(0, 0, W, H)
  const bd = c.createLinearGradient(0, 0, W, H); bd.addColorStop(0, c1); bd.addColorStop(.5, c2); bd.addColorStop(1, c1)
  c.strokeStyle = bd; c.lineWidth = 14; roundRect(c, 7, 7, W - 14, H - 14, 28); c.stroke()

  // faixa do topo
  c.fillStyle = c2; roundRect(c, 40, 40, W - 80, 56, 14); c.fill()
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = 'bold 26px Georgia, serif'; c.fillText('📖  RPG DUDA', W / 2, 69)

  // foto com moldura
  const px = 70, py = 124, pw = W - 140, ph = 500
  const fr = c.createLinearGradient(px, py, px + pw, py + ph); fr.addColorStop(0, c1); fr.addColorStop(.5, c2); fr.addColorStop(1, c1)
  c.fillStyle = fr; roundRect(c, px - 12, py - 12, pw + 24, ph + 24, 22); c.fill()
  c.save(); roundRect(c, px, py, pw, ph, 14); c.clip()
  c.fillStyle = '#27272a'; c.fillRect(px, py, pw, ph)
  const im = await loadImage(sheet.image)
  if (im) {
    const k = Math.max(pw / im.width, ph / im.height) // "cover": preenche a moldura cortando as sobras
    const dw = im.width * k, dh = im.height * k
    c.drawImage(im, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh)
  } else {
    c.fillStyle = '#52525b'; c.font = 'bold 180px Georgia, serif'
    c.fillText((sheet.name || '?').trim().charAt(0).toUpperCase(), W / 2, py + ph / 2)
  }
  c.restore()

  // nome e subtítulo
  c.fillStyle = '#fbbf24'; fit(c, sheet.name || 'Sem nome', W - 120, 56)
  c.fillText(sheet.name || 'Sem nome', W / 2, 690)
  const sub = subtitle ?? [sheet.level ? `Nível ${sheet.level}` : '', sheet.race, sheet.klass].filter(Boolean).join(' • ')
  c.fillStyle = '#d4d4d8'; fit(c, sub || ' ', W - 120, 28, 'normal'); c.fillText(sub, W / 2, 736)
  if (sheet.player) { c.fillStyle = '#a1a1aa'; c.font = '22px Georgia, serif'; c.fillText(`Player: ${sheet.player}`, W / 2, 774) }

  // barras de status (só as que têm máximo)
  let y = 818
  c.textAlign = 'left'
  for (const d of VITALS) {
    const v = vitalOf(sheet, d.k)
    if (!v.max) continue
    c.fillStyle = '#d4d4d8'; c.font = '22px Georgia, serif'; c.fillText(`${d.icon} ${d.label}`, 70, y)
    c.textAlign = 'right'; c.fillText(`${v.cur} / ${v.max}`, W - 70, y); c.textAlign = 'left'
    c.fillStyle = '#27272a'; roundRect(c, 70, y + 14, W - 140, 16, 8); c.fill()
    c.fillStyle = BAR_COLORS[d.k] ?? '#a855f7'
    const w = Math.max(0, Math.min(1, v.cur / v.max)) * (W - 140)
    if (w > 0) { roundRect(c, 70, y + 14, Math.max(16, w), 16, 8); c.fill() }
    y += 56
  }

  // "código de barras" decorativo, gerado a partir do nome
  let h = 7; for (const ch of sheet.name + sheet.player) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  c.fillStyle = '#e4e4e7'; let x = 70
  while (x < W - 70) { const bw = 2 + (h % 5); h = (h * 1103515245 + 12345) >>> 0; if ((h >> 7) % 3) c.fillRect(x, H - 86, bw, 38); x += bw + 3 }

  return new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('Não foi possível gerar o cartão.'))), 'image/png'))
}
