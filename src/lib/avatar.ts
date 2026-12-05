/**
 * Deterministic pixel-art avatar generator.
 *
 * The avatar is derived from the immutable user UUID: the same user always gets the
 * same pixel character, with no server round-trip and no external service.
 * It is decorative only and must never be treated as identity evidence.
 */

export interface AvatarData {
  cells: number[][];
  palette: string[];
  size: number;
}

export const AVATAR_PALETTES: string[][] = [
  ['#2A2320', '#FF784D', '#FFA06D', '#F7F4F1', '#3A2C25'],
  ['#221E2B', '#8C7BFF', '#B9AEFF', '#F7F4F1', '#2E2940'],
  ['#1D2622', '#35B982', '#7FE0B4', '#F7F4F1', '#2A3A31'],
  ['#26221A', '#F2B84B', '#FFD98A', '#F7F4F1', '#3A3225'],
  ['#221D1D', '#E45E58', '#FF9C97', '#F7F4F1', '#332929'],
  ['#1B2124', '#57B8E4', '#9FD9F5', '#F7F4F1', '#26333A'],
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateAvatar(
  seed: string,
  config?: { palette?: number; accessories?: number; eyes?: number; mouth?: number } | null,
): AvatarData {
  const rand = mulberry32(hashSeed(seed || 'peymano'));
  const paletteIndex = config?.palette ?? Math.floor(rand() * AVATAR_PALETTES.length);
  const palette = AVATAR_PALETTES[paletteIndex % AVATAR_PALETTES.length];
  const size = 10;
  const cells: number[][] = Array.from({ length: size }, () => Array(size).fill(0));

  // Head silhouette with rounded corners
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const corner = (x === 1 || x === size - 2) && (y === 1 || y === size - 2);
      cells[y][x] = corner ? 0 : 1;
    }
  }

  // Asymmetric "hair / accessory" band on top rows
  for (let x = 1; x < size - 1; x += 1) {
    if (rand() > 0.18) cells[1][x] = 2;
    if (rand() > 0.55) cells[2][x] = 2;
  }

  // Two mirrored eyes
  const eyeY = 4 + Math.floor(rand() * 2);
  const eyeColors = [3, 0];
  const eyeColor = eyeColors[config?.eyes ?? Math.floor(rand() * eyeColors.length)];
  cells[eyeY][3] = eyeColor;
  cells[eyeY][size - 4] = eyeColor;
  cells[eyeY + 1][3] = eyeColor;
  cells[eyeY + 1][size - 4] = eyeColor;

  // Mouth
  const mouthY = eyeY + 3 > size - 2 ? size - 3 : eyeY + 3;
  const width = 2 + Math.floor(rand() * 3);
  const start = Math.floor((size - width) / 2);
  for (let i = 0; i < width; i += 1) cells[mouthY][start + i] = 4;

  // Cheek accents
  if (rand() > 0.5) {
    cells[eyeY + 2][2] = 4;
    cells[eyeY + 2][size - 3] = 4;
  }

  return { cells, palette, size };
}
