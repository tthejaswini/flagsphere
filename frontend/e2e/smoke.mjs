// Browser smoke test. Needs the API on :8000 and the web app on :3000 (npm run dev).
// Run:  npm i -D playwright && npx playwright install chromium && node e2e/smoke.mjs
import { chromium } from 'playwright'
const B = process.env.WEB_URL || 'http://localhost:3000'
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage()
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400 && r.url().includes(':8000') && !r.url().includes('/auth/login')) errs.push(r.status() + ' ' + r.url()) })
const ok = (m) => console.log('OK  ', m)
// landing -> demo login
await p.goto(B + '/'); await p.waitForSelector('text=Ship features safely')
await p.fill('#lp-range', '70'); await p.waitForTimeout(200)
const txt = await p.textContent('.lp-demo-count'); ok('landing slider: ' + txt.trim())
await p.click('text=Try the demo'); await p.waitForURL('**/dashboard'); await p.waitForSelector('text=Overview'); ok('demo login from landing')
// wrong password message
await c.clearCookies(); await p.evaluate(() => localStorage.clear()); await p.goto(B + '/login')
await p.fill('#who', 'demo'); await p.fill('#pw', 'nope-nope'); await p.click('button.auth-primary'); await p.waitForSelector('.auth-error')
ok('wrong password shows: ' + (await p.textContent('.auth-error')).trim())
// register validation + success
await p.goto(B + '/register'); const u = 'e2e' + Date.now()
await p.fill('#un', 'bad name'); await p.fill('#em', u + '@example.com'); await p.fill('#pw', 'secret123'); await p.click('button.auth-primary')
ok('register space rule: ' + (await p.textContent('.auth-error')).trim())
await p.fill('#un', u); await p.fill('#name', 'E2E Tester'); await p.click('button.auth-primary'); await p.waitForURL('**/dashboard'); ok('register -> dashboard as ' + (await p.textContent('header')).includes('E2E Tester'))
// flags: toggle with switch, audit shows actor
await p.click('text=Feature Flags >> nth=0'); await p.waitForSelector('.flag-table')
const sw = p.locator('button.switch').nth(3); const before = await sw.getAttribute('aria-checked'); await sw.click(); await p.waitForTimeout(500)
ok(`toggle switch ${before} -> ${await sw.getAttribute('aria-checked')}`)
await p.reload(); await p.waitForSelector('.flag-table'); ok('toggle persisted after reload: ' + await p.locator('button.switch').nth(3).getAttribute('aria-checked'))
// detail page: rollout
await p.click('text=checkout_v2_flow >> nth=0'); await p.waitForSelector('text=Percentage Rollout')
await p.click('button:has-text("75%")'); await p.click('button:has-text("Save Rollout")'); await p.waitForSelector('text=Saved'); ok('rollout saved at 75%')
// sandbox
await p.click('a:has-text("Sandbox")'); await p.waitForSelector('#sb-flag'); await p.selectOption('#sb-flag', 'checkout_v2_flow')
await p.click('text=Try 50 users'); await p.waitForSelector('text=of 50'); ok('50-user sample: ' + (await p.textContent('.sb-value strong')).trim() + ' (rollout is on production by default env? env=development)')
await p.click('text=Check this user'); await p.waitForSelector('text=Reason code'); ok('single check reason: ' + (await p.textContent('.sb-meta .code')).trim())
// analytics shows counts
await p.click('a:has-text("Analytics")'); await p.waitForSelector('text=Evaluations per flag'); ok('analytics lists flags with data')
// audit
await p.click('a:has-text("Audit Log")'); await p.waitForTimeout(1000); const audit = await p.textContent('main'); ok('audit contains our actor: ' + audit.includes('E2E Tester'))
// overview activity
await p.click('a:has-text("Overview")'); await p.waitForSelector('text=Recent activity'); ok('overview activity: ' + (await p.textContent('.feed')).includes('E2E Tester'))
// phone drawer
const m = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await m.newPage()
await q.goto(B + '/login'); await q.click('text=Try the demo'); await q.waitForSelector('text=Overview')
await q.click('button[aria-label="Open menu"]'); await q.waitForTimeout(300); const inView = await q.evaluate(() => document.querySelector('.sidebar-aside').getBoundingClientRect().left >= 0)
ok('phone drawer opens: ' + inView); await q.click('.sidebar-aside >> text=Feature Flags'); await q.waitForSelector('.flag-table'); await q.waitForTimeout(400); ok('drawer closes + navigates: ' + await q.evaluate(() => document.querySelector('.sidebar-aside').getBoundingClientRect().right <= 0))
console.log('problems so far:', errs.length ? errs : 'none'); errs.length = 0   // (the next step deliberately causes 401s)
// expired token -> back to login
await p.evaluate(() => localStorage.setItem('token', 'garbage')); await p.goto(B + '/flags'); await p.waitForURL('**/login', { timeout: 8000 }); ok('bad/expired token sends you to login')
await b.close()
