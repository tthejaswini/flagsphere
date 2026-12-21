import { chromium } from 'playwright'
// Create-flag dialog: validation message, Esc to close, a valid flag. Needs the API on :8000 and the web app on :3000.
const B = process.env.WEB_URL || 'http://localhost:3000'
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
await p.goto(B + '/login?demo=1'); await p.waitForSelector('text=Recent activity'); await p.goto(B + '/flags'); await p.waitForSelector('.flag-table')
await p.click('text=Create flag'); await p.fill('input[placeholder="my_flag_key"]', 'Bad!Key'); await p.fill('input[placeholder="My Feature Flag"]', 'Bad key test'); await p.click('[role=dialog] button[type=submit]')
await p.waitForSelector('text=/String should match|pattern|lowercase/i', { timeout: 5000 }).then(() => console.log('OK   readable error shown for a bad key')).catch(async () => console.log('ERR  text:', (await p.textContent('[role=dialog]')).slice(0, 300)))
await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log('OK   Esc closes dialog:', (await p.locator('[role=dialog]').count()) === 0)
await p.click('text=Create flag'); await p.fill('input[placeholder="my_flag_key"]', 'Good Key 1'); await p.fill('input[placeholder="My Feature Flag"]', 'Good key'); await p.click('[role=dialog] button[type=submit]'); await p.waitForSelector('text=good_key_1'); console.log('OK   valid flag created (spaces become underscores)')
console.log('title:', await p.title()); await b.close()
