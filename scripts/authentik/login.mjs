import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(new URL('../../apps/web/package.json', import.meta.url))('@playwright/test')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(12000)
  const callback = 'http://127.0.0.1:19075/api/sso/authentik/callback'
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.href.startsWith(callback + '?')) return route.fulfill({ body: 'OK' })
    if (url.origin === 'http://127.0.0.1:19073') return route.continue()
    return route.abort()
  })
  await page.goto(readFileSync(0, 'utf8'))
  const user = page.locator('input[name=uidField]')
  await user.fill('mw-test')
  await user.press('Enter')
  await user.waitFor({ state: 'hidden' })
  const password = page.locator('input[type=password]:visible')
  await password.fill(process.env.MW_AUTHENTIK_TEST_PASSWORD)
  const redirect = page.waitForRequest(request => request.url().startsWith(callback + '?'))
  await password.press('Enter')

  process.stdout.write(JSON.stringify(Object.fromEntries(new URL((await redirect).url()).searchParams)))
} catch (error) {
  console.error('Authentik browser login failed', error.name)
  process.exitCode = 1
} finally {
  await browser.close()
}
