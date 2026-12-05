// Deterministic Pixel-Art Avatar Generator for PEYMANO
// Generates unique, memorable 8x8 pixel characters based on user UUID or seed.

export interface PixelAvatarConfig {
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  eyeColor: string;
  bgColor: string;
  accessory?: 'glasses' | 'headband' | 'beard' | 'none';
}

const PALETTES = {
  skin: ['#FFDCB1', '#E5C298', '#E0AC69', '#C68642', '#8D5524', '#FCD0A1'],
  hair: ['#1A1A1A', '#3D2314', '#6A4E38', '#A23B22', '#D29C42', '#FF784D', '#546E7A'],
  shirt: ['#FF784D', '#35B982', '#4B7BFF', '#9C27B0', '#F2B84B', '#E91E63', '#00BCD4'],
  bg: ['#1E1A17', '#171D24', '#15241C', '#281721', '#211E17', '#1B1B1E'],
  eyes: ['#100F0E', '#2B1700', '#1C3144', '#194A32']
};

function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function generateAvatarConfigFromSeed(seed: string): PixelAvatarConfig {
  const hash = hashString(seed || 'peymano-default');
  
  const skinIndex = hash % PALETTES.skin.length;
  const hairIndex = (hash >> 3) % PALETTES.hair.length;
  const shirtIndex = (hash >> 6) % PALETTES.shirt.length;
  const bgIndex = (hash >> 9) % PALETTES.bg.length;
  const eyeIndex = (hash >> 12) % PALETTES.eyes.length;
  
  const accessories: ('glasses' | 'headband' | 'beard' | 'none')[] = ['none', 'glasses', 'headband', 'beard', 'none'];
  const accIndex = (hash >> 15) % accessories.length;

  return {
    skinColor: PALETTES.skin[skinIndex],
    hairColor: PALETTES.hair[hairIndex],
    shirtColor: PALETTES.shirt[shirtIndex],
    bgColor: PALETTES.bg[bgIndex],
    eyeColor: PALETTES.eyes[eyeIndex],
    accessory: accessories[accIndex]
  };
}

export function generatePixelGrid(config: PixelAvatarConfig): string[][] {
  const S = config.skinColor;
  const H = config.hairColor;
  const B = config.shirtColor;
  const E = config.eyeColor;
  const G = config.bgColor;
  const A = '#FFFFFF'; // Accessory accent

  // 8x8 Pixel Grid representation of character portrait
  const grid = [
    [G, G, H, H, H, H, G, G],
    [G, H, H, H, H, H, H, G],
    [G, H, S, S, S, S, H, G],
    [G, H, E, S, S, E, H, G],
    [G, S, S, S, S, S, S, G],
    [G, S, S, S, S, S, S, G],
    [G, B, B, S, S, B, B, G],
    [B, B, B, B, B, B, B, B],
  ];

  if (config.accessory === 'glasses') {
    grid[3][1] = '#FFFFFF';
    grid[3][2] = '#000000';
    grid[3][3] = '#FFFFFF';
    grid[3][4] = '#FFFFFF';
    grid[3][5] = '#000000';
    grid[3][6] = '#FFFFFF';
  } else if (config.accessory === 'headband') {
    grid[1][1] = '#FF784D';
    grid[1][2] = '#FF784D';
    grid[1][3] = '#FF784D';
    grid[1][4] = '#FF784D';
    grid[1][5] = '#FF784D';
    grid[1][6] = '#FF784D';
  } else if (config.accessory === 'beard') {
    grid[5][2] = H;
    grid[5][3] = H;
    grid[5][4] = H;
    grid[5][5] = H;
  }

  return grid;
}
