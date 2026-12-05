// Live smoke check against the deployed GitHub Pages URL.
// Renders the real site in Chromium, waits for the SPA to mount, prints the
// visible text and fails when the app did not render.
import { chromium } from 'playwright'

const BASE = process.env.SMOKE_URL ?? 'https://miimcode5.github.io/Pymano/'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(String(e)))

async function visit(url, label, ready) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForFunction(ready, null, { timeout: 30000 })
  const text = (await page.locator('#root').innerText()).replace(/\s+/g, ' ').trim()
  console.log(`\n[${label}] ${url}\n→ ${text.slice(0, 400)}`)
  if (!text) throw new Error(`${label}: #root is empty`)
  return text
}

let ok = true
try {
  const home = await visit(BASE, 'home', () => document.querySelector('#root')?.children.length > 0)
  if (!/پیمانو/.test(home)) throw new Error('home: brand name not rendered')

  await visit(`${BASE}auth/login`, 'login', () => /ورود|ایمیل/.test(document.querySelector('#root')?.innerText ?? ''))

  // Deep link must be restored by 404.html + history fallback.
  await page.goto(`${BASE}contracts/not-a-real-id`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(2500)
  const deep = (await page.locator('#root').innerText()).replace(/\s+/g, ' ').trim()
  console.log(`\n[deep-link] ${page.url()}\n→ ${deep.slice(0, 200)}`)
  if (!deep) throw new Error('deep link: #root is empty')

  await page.screenshot({ path: 'live-home.png', fullPage: true })
  console.log('\nOK: live app rendered')
} catch (error) {
  ok = false
  console.error('\nFAILED:', error.message)
} finally {
  if (errors.length) console.log('\nConsole errors:\n' + errors.slice(0, 10).join('\n'))
  await browser.close()
  process.exit(ok ? 0 : 1)
}
