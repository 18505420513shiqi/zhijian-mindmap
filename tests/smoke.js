import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile, copyFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const url = process.argv[2] || 'http://localhost:4376'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = [], requests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url())
  })
  const wait = (ms = 600) => page.waitForTimeout(ms)
  const nodes = page.locator('.markmap-node')
  const transform = () => page.locator('svg>g').getAttribute('transform')
  const click = async selector => { await page.click(selector); await wait() }
  await page.goto(url)
  await wait()
  console.log(requests, errors)
  assert.equal(await nodes.count(), 20)
  const original = await transform()
  await click('#plus')
  assert.notEqual(await transform(), original)
  await click('#minus')
  await click('#fit')
  await page.mouse.move(750, 320)
  const beforeDrag = await transform()
  await page.mouse.down()
  await page.mouse.move(780, 360, { steps: 5 })
  await page.mouse.up()
  assert.notEqual(await transform(), beforeDrag)
  const beforeWheel = await transform()
  await page.mouse.wheel(0, -100)
  await wait()
  assert.notEqual(await transform(), beforeWheel)
  await click('#fit')
  await click('g[data-depth="1"] circle')
  assert.equal(await nodes.count(), 1)
  await click('#expand')
  assert.equal(await nodes.count(), 20)

  const editor = page.locator('textarea')
  await editor.dispatchEvent('compositionstart')
  await editor.fill('# 中文输入')
  await wait(300)
  assert.equal(await nodes.count(), 20)
  await editor.dispatchEvent('compositionend')
  await wait(100)
  assert.equal(await nodes.count(), 20)
  await wait()
  assert.equal(await nodes.count(), 1)
  await page.reload()
  assert.equal(await editor.inputValue(), '# 中文输入')
  const upload = async (name, buffer) => {
    await page.locator('input').setInputFiles({ name, mimeType: 'text/plain', buffer })
    await wait()
  }
  await upload('bad.csv', Buffer.from('wrong'))
  assert.match(await page.innerText('#message'), /请选择/)
  await upload('big.md', Buffer.alloc(2097153))
  assert.match(await page.innerText('#message'), /2 MB/)
  const content = '# 离线测试\n- 分支\n- ![图](https://example.org/test.png)\n- </script><script>alert(1)</script>'
  for (const ext of ['md','markdown','txt']) {
    await upload('test.' + ext, Buffer.from(content))
    assert.equal(await editor.inputValue(), content)
    assert.equal(await nodes.count(), 4)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await click('nav button:last-child')
  assert(await page.isVisible('svg'))
  await click('#collapse')
  assert.equal(await nodes.count(), 1)
  await click('#expand')
  assert.equal(await nodes.count(), 4)
  async function download(selector) {
    await page.click('summary')
    const event = page.waitForEvent('download', {timeout: 4000})
    await page.click(selector)
    return (await event).path()
  }
  assert.equal(await readFile(await download('#markdown'), 'utf8'), content)
  const file = await download('#html')
  const offline = file + '.html'
  await copyFile(file, offline)
  assert(requests.every(path => new URL(path).origin === new URL(url).origin))
  const count = requests.length
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(offline).href)
  await wait()
  console.log(requests, errors)
  assert.equal(await nodes.count(), 4)
  await click('#collapse')
  assert.equal(await nodes.count(), 1)
  await click('#expand')
  assert.equal(await nodes.count(), 4)
  assert.equal(requests.length, count)
  assert.deepEqual(errors, [])
  console.log('PASS', url)
} finally { await browser.close() }
