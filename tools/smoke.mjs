// Live smoke check against the deployed GitHub Pages URL.
// Renders the real site in Chromium, waits for the SPA to mount, prints the
// visible text and fails when the app did not render. Diagnostics (log, HTML
// snapshot, screenshot) are written next to the script for CI pickup.
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const BASE = process.env.SMOKE_URL ?? 'https://miimcode5.github.io/Pymano/'
const log = []
const say = (...parts) => {
  const line = parts.join(' ')
  log.push(line)
  console.log(line)
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(String(e)))
page.on('requestfailed', (r) => errors.push(`requestfailed ${r.url()} ${r.failure()?.errorText ?? ''}`))
const missing = []
page.on('response', (r) => {
  if (r.status() >= 400) missing.push(`HTTP ${r.status()} ${r.url()}`)
})

const rootText = async () => {
  try {
    return (await page.locator('#root').innerText({ timeout: 3000 })).replace(/\s+/g, ' ').trim()
  } catch {
    return ''
  }
}

let ok = true
try {
  // CDN copies can lag behind a deployment; retry with a cache-buster until the
  // freshly built bundle is the one being served.
  let response = null
  let home = ''
  for (let attempt = 0; attempt < 8; attempt += 1) {
    response = await page.goto(`${BASE}?smoke=${Date.now()}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    say(`attempt ${attempt}: HTTP ${response?.status()} ${page.url()}`)
    for (let i = 0; i < 4; i += 1) {
      home = await rootText()
      if (home && /پیمانو/.test(home)) break
      say(`  wait ${i}: ${home.slice(0, 120) || '(empty #root)'}`)
      await page.waitForTimeout(2500)
    }
    if (home && /پیمانو/.test(home)) break
    await page.waitForTimeout(15000)
  }
  say(`home text: ${home.slice(0, 300) || '(empty)'}`)
  if (!home) throw new Error('home: #root is empty')
  if (!/پیمانو/.test(home)) throw new Error('home: brand name not rendered')

  await page.goto(`${BASE}auth/login`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(4000)
  const login = await rootText()
  say(`login text: ${login.slice(0, 200) || '(empty)'}`)
  if (!/ورود/.test(login)) throw new Error('login: form did not render')

  await page.goto(`${BASE}contracts/not-a-real-id`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(5000)
  const deep = await rootText()
  say(`deep link ${page.url()}: ${deep.slice(0, 200) || '(empty)'}`)
  if (!deep) throw new Error('deep link: #root is empty')

  await page.screenshot({ path: 'live-home.png', fullPage: true })
  say('OK: live app rendered')
} catch (error) {
  ok = false
  say(`FAILED: ${error.message}`)
  try {
    await page.screenshot({ path: 'live-home.png', fullPage: true })
  } catch {
    say('screenshot failed')
  }
  try {
    await writeFile('live-page.html', await page.content())
  } catch {
    say('html dump failed')
  }
} finally {
  if (missing.length) say(`\nbad responses:\n${[...new Set(missing)].slice(0, 15).join('\n')}`)
  if (errors.length) say(`\nconsole/network errors:\n${errors.slice(0, 15).join('\n')}`)
  await writeFile('smoke.log', log.join('\n') + '\n')
  await browser.close()
  process.exit(ok ? 0 : 1)
}
