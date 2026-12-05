#!/usr/bin/env node
/**
 * Renders the PEYMANO profile picture used by the Rubika bot (@pymanobot).
 *
 * The emblem is the official vector trace from public/brand/peymano-logo-master.svg,
 * so the avatar can never drift away from the brand mark. Outputs:
 *   public/brand/rubika-avatar-1024.png   master
 *   public/brand/rubika-avatar-512.png    upload size for Rubika
 *
 * Usage: node scripts/rubika-avatar.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const master = readFileSync(join(root, 'public/brand/peymano-logo-master.svg'), 'utf8');
const path = master.match(/ d="([^"]+)"/)?.[1];

if (!path) throw new Error('logo path not found in peymano-logo-master.svg');

const SIZE = 1024;

// Keep the emblem inside the circle that Rubika (and every messenger) crops to:
// a 560px-tall mark in a 1024px square survives the round mask comfortably.
const SCALE = 560 / 1000;
const markWidth = 972.48 * SCALE;
const offsetX = -markWidth / 2;
const offsetY = -280;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2A211A"/>
      <stop offset="0.52" stop-color="#18140F"/>
      <stop offset="1" stop-color="#0D0B09"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.44" r="0.56">
      <stop offset="0" stop-color="#F38F2E" stop-opacity="0.30"/>
      <stop offset="0.55" stop-color="#F38F2E" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#F38F2E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mark" x1="0.15" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="#FFA05A"/>
      <stop offset="0.45" stop-color="#FF784D"/>
      <stop offset="1" stop-color="#F38F2E"/>
    </linearGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.74">
      <stop offset="0.62" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.5"/>
    </radialGradient>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#glow)"/>

  <!-- hairline ring keeps the avatar from floating on a flat dark square -->
  <circle cx="512" cy="512" r="452" fill="none" stroke="#F38F2E" stroke-opacity="0.16" stroke-width="2"/>

  <g transform="translate(512 512)">
    <g transform="translate(${offsetX.toFixed(2)} ${offsetY}) scale(${SCALE})">
      <path fill="url(#mark)" fill-rule="evenodd" d="${path}"/>
    </g>
  </g>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#vignette)"/>
</svg>`;

const buffer = Buffer.from(svg);

await sharp(buffer).png().toFile(join(root, 'public/brand/rubika-avatar-1024.png'));
await sharp(buffer).resize(512, 512).png().toFile(join(root, 'public/brand/rubika-avatar-512.png'));

// A light-background round preview so the crop can be judged at a glance.
const mask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><circle cx="512" cy="512" r="512" fill="#fff"/></svg>`,
);
const rounded = await sharp(buffer)
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toBuffer();

await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: '#EFE9E2' } })
  .composite([{ input: rounded }])
  .png()
  .toFile(join(root, 'public/brand/rubika-avatar-preview.png'));

writeFileSync(join(root, 'public/brand/rubika-avatar.svg'), svg);
console.log('rubika avatar written: 1024, 512, preview, svg');
