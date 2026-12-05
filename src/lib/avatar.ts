// Deterministic pixel-art avatar generated locally from an immutable user UUID.
// Decorative only — never used as identity evidence.

const PALETTES: [string, string, string][] = [
  ['#FF784D', '#FFA06D', '#2B1F17'],
  ['#35B982', '#8FE6BF', '#14251C'],
  ['#F2B84B', '#FFDFA0', '#2A2113'],
  ['#6FA8FF', '#B7D3FF', '#141C2A'],
  ['#E45E58', '#FFB3AE', '#2A1615'],
  ['#B98BFF', '#DCC7FF', '#1F1830'],
  ['#4ED8D8', '#B6F4F4', '#122626'],
  ['#FF8FB1', '#FFC9DA', '#2A1620'],
]

function fnv1a(str: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export interface AvatarSpec {
  cells: boolean[]
  background: string
  primary: string
  secondary: string
  grid: number
}

/** 8x8 mirrored grid → classic pixel avatar look, stable per seed. */
export function avatarSpec(seed: string): AvatarSpec {
  const h = fnv1a(seed || 'peymano')
  const palette = PALETTES[h % PALETTES.length]
  const grid = 8
  const cells: boolean[] = Array.from({ length: grid * grid }, () => false)
  let state = h || 1
  const rand = () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    state >>>= 0
    return state / 0xffffffff
  }
  const half = grid / 2
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < half; x += 1) {
      const on = rand() > 0.46
      cells[y * grid + x] = on
      cells[y * grid + (grid - 1 - x)] = on
    }
  }
  return { cells, background: palette[2], primary: palette[0], secondary: palette[1], grid }
}

export function avatarSvg(seed: string, size = 96): string {
  const spec = avatarSpec(seed)
  const cell = 8
  const rects: string[] = []
  spec.cells.forEach((on, i) => {
    if (!on) return
    const x = (i % spec.grid) * cell
    const y = Math.floor(i / spec.grid) * cell
    const fill = (i + x + y) % 7 === 0 ? spec.secondary : spec.primary
    rects.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${fill}"/>`)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="64" height="64" fill="${spec.background}"/>${rects.join('')}</svg>`
}

export function avatarDataUrl(seed: string, size = 96): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg(seed, size))}`
}
