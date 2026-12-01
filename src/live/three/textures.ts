/**
 * Procedural textures, drawn on a <canvas> in code.
 * No image files are downloaded, and every texture is created once and shared.
 */
import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

/** Small deterministic random generator, so textures look the same every time. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function make(
  key: string,
  size: [number, number],
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts: { repeat?: boolean; srgb?: boolean } = {},
) {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = size[0]
  canvas.height = size[1]
  const ctx = canvas.getContext('2d')!
  draw(ctx, size[0], size[1])
  const tex = new THREE.CanvasTexture(canvas)
  if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace
  if (opts.repeat !== false) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  cache.set(key, tex)
  return tex
}

/** Fill with a base colour plus many small random speckles. */
function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, colors: string[], count: number, seed: number, maxSize = 2) {
  const r = rng(seed)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    const s = 0.5 + r() * maxSize
    ctx.fillRect(r() * w, r() * h, s, s)
  }
}

export const asphaltTexture = () =>
  make('asphalt', [512, 512], (ctx, w, h) => {
    speckle(ctx, w, h, '#3b3c40', ['#2e2f33', '#46474c', '#55565b', '#323336', '#4c4d52'], 26000, 7, 1.6)
    // faint darker patches (rubber and repairs)
    const r = rng(11)
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(20,20,22,${0.04 + r() * 0.05})`
      ctx.beginPath()
      ctx.ellipse(r() * w, r() * h, 30 + r() * 80, 10 + r() * 30, r() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
  })

export const runoffTexture = () =>
  make('runoff', [256, 256], (ctx, w, h) => speckle(ctx, w, h, '#4d4e53', ['#43444a', '#5a5b60', '#3e3f44'], 9000, 13, 1.4))

export const grassTexture = () =>
  make('grass', [512, 512], (ctx, w, h) => {
    speckle(ctx, w, h, '#44712f', ['#3d6829', '#4b7a34', '#538239', '#386124', '#5a893d'], 30000, 21, 1.8)
    // mowing stripes
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)'
      ctx.fillRect(x, 0, 32, h)
    }
  })

/** Neutral (light grey-green) detail texture – the terrain's vertex colours give the actual colour. */
export const terrainTexture = () =>
  make('terrain', [512, 512], (ctx, w, h) => {
    speckle(ctx, w, h, '#c9cfc2', ['#b5bcad', '#d6dbd0', '#a9b09f', '#e0e4da', '#bfc6b6'], 34000, 31, 2.5)
    const r = rng(37)
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,100,80'},0.08)`
      ctx.beginPath()
      ctx.ellipse(r() * w, r() * h, 20 + r() * 70, 15 + r() * 50, r() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
  })

export const gravelTexture = () =>
  make('gravel', [256, 256], (ctx, w, h) => speckle(ctx, w, h, '#b9a98c', ['#a8977a', '#cbbc9f', '#9a8a6f', '#d8cbb0', '#8f7f66'], 16000, 41, 2.2))

export const curbTexture = () =>
  make('curb', [128, 16], (ctx, w, h) => {
    ctx.fillStyle = '#d4202b'
    ctx.fillRect(0, 0, w / 2, h)
    ctx.fillStyle = '#f2f2f2'
    ctx.fillRect(w / 2, 0, w / 2, h)
    // subtle ridge shading
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.fillRect(0, h - 3, w, 3)
  })

export const armcoTexture = () =>
  make('armco', [16, 64], (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#9ea4aa')
    g.addColorStop(0.25, '#d6dade')
    g.addColorStop(0.45, '#8b9197')
    g.addColorStop(0.55, '#9ea4aa')
    g.addColorStop(0.75, '#d6dade')
    g.addColorStop(1, '#7d8389')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })

export const concreteTexture = () =>
  make('concrete', [128, 128], (ctx, w, h) => speckle(ctx, w, h, '#b9b6ae', ['#aaa79f', '#c6c3bb', '#a19e96'], 3000, 51, 1.5))

export const fenceTexture = () =>
  make(
    'fence',
    [64, 64],
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(200,205,210,0.9)'
      ctx.lineWidth = 1.5
      for (let i = -w; i < w * 2; i += 8) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i + h, h)
        ctx.moveTo(i + h, 0)
        ctx.lineTo(i, h)
        ctx.stroke()
      }
    },
    { srgb: true },
  )

export const crowdTexture = () =>
  make('crowd', [256, 128], (ctx, w, h) => {
    speckle(ctx, w, h, '#2a2a30', ['#e10600', '#f5f5f5', '#ffcd00', '#1e5bc6', '#ff8000', '#27f4d2', '#333', '#666', '#c9c2b4'], 5200, 61, 2.4)
  })

export const garageTexture = () =>
  make('garage', [512, 64], (ctx, w, h) => {
    ctx.fillStyle = '#d9dade'
    ctx.fillRect(0, 0, w, h)
    for (let x = 6; x < w; x += 42) {
      ctx.fillStyle = '#1a1b20'
      ctx.fillRect(x, 18, 34, h - 18)
      ctx.fillStyle = '#e10600'
      ctx.fillRect(x, 12, 34, 3)
    }
    ctx.fillStyle = '#6b7c8f'
    ctx.fillRect(0, 0, w, 8)
  })

export const blobShadowTexture = () =>
  make(
    'blob',
    [128, 128],
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      g.addColorStop(0, 'rgba(0,0,0,0.55)')
      g.addColorStop(0.6, 'rgba(0,0,0,0.25)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    },
    { repeat: false },
  )

/** Broadcast-style label: dark pill with a colour bar and text (car labels, corner names). */
export function labelTexture(text: string, barColor: string | null) {
  return make(
    `label:${text}:${barColor}`,
    [256, 64],
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.font = '900 38px "Titillium Web", Arial, sans-serif'
      const textW = ctx.measureText(text).width
      const bar = barColor ? 12 : 0
      const boxW = Math.min(w - 4, textW + bar + 28)
      const x0 = (w - boxW) / 2
      ctx.fillStyle = 'rgba(8,8,12,0.82)'
      ctx.beginPath()
      ctx.roundRect(x0, 6, boxW, h - 12, 8)
      ctx.fill()
      if (barColor) {
        ctx.fillStyle = barColor
        ctx.fillRect(x0, 6, bar, h - 12)
      }
      ctx.fillStyle = '#ffffff'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.fillText(text, x0 + bar + 14, h / 2 + 2)
    },
    { repeat: false },
  )
}

/** Text on a transparent texture, e.g. car numbers or "DRS" boards. */
export function textTexture(text: string, opts: { color?: string; background?: string; font?: string; size?: [number, number] } = {}) {
  const [w, h] = opts.size ?? [128, 64]
  return make(
    `text:${text}:${opts.color}:${opts.background}:${opts.font}:${w}x${h}`,
    [w, h],
    (ctx) => {
      if (opts.background) {
        ctx.fillStyle = opts.background
        ctx.fillRect(0, 0, w, h)
      } else ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = opts.color ?? '#ffffff'
      ctx.font = opts.font ?? `italic 900 ${Math.round(h * 0.78)}px "Titillium Web", Arial, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, w / 2, h / 2 + h * 0.04)
    },
    { repeat: false },
  )
}
