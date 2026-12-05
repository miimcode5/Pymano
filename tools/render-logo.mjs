// Rasterize an SVG logo variant to PNG using @resvg/resvg-js.
// usage: node tools/render-logo.mjs <in.svg> <out.png> <width> <hexColor?>
import fs from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const [, , input, output, width = '1024', color] = process.argv
let svg = fs.readFileSync(input, 'utf8')
if (color) svg = svg.replace(/fill="#[0-9A-Fa-f]{3,8}"/g, `fill="${color}"`)
const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: Number(width) }, background: 'rgba(0,0,0,0)' })
fs.writeFileSync(output, resvg.render().asPng())
console.log(`${output} written`)
