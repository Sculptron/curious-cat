import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findRoute } from './homeSteps.ts'

const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) '
const here = { host: 'cat.example', pathname: '/' }

/** The labels to tap, first way first, or where the person is sent. */
function taps(agent: string, apple: boolean) {
  const route = findRoute(agent, apple, here)
  if (route.kind === 'elsewhere') return `to ${route.browser}`
  return route.ways.map((w) => `${w.edge}: ${w.steps.map((s) => s.label).join(' > ')}`)
}

test('Safari on an iPhone, by version', () => {
  const rest = 'View More > Add to Home Screen > Add'
  assert.deepEqual(taps(`${iPhone}Version/27.2 Mobile/15E148 Safari/604.1`, true), [`bottom: Three lines > Share > ${rest}`, `bottom: Share > ${rest}`])
  assert.deepEqual(taps(`${iPhone}Version/26.4 Mobile/15E148 Safari/604.1`, true), [`bottom: Three dots > Share > ${rest}`, `bottom: Share > ${rest}`])
  assert.deepEqual(taps(`${iPhone}Version/18.6 Mobile/15E148 Safari/604.1`, true), ['bottom: Share > Add to Home Screen > Add'])
})

test('an iPad has its share button at the top, also when it calls itself a Mac', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15'
  assert.deepEqual(taps(mac, true), ['top: Share > View More > Add to Home Screen > Add'])
})

test('other browsers on an iPhone', () => {
  assert.match(taps(`${iPhone}CriOS/157.0 Mobile/15E148 Safari/604.1`, true)[0], /^top: Share/)
  assert.equal(taps(`${iPhone}FxiOS/160.0 Mobile/15E148 Safari/605.1.15`, true), 'to Safari')
  assert.equal(taps(`${iPhone}Mobile/23H20 Instagram 455.0`, true), 'to Safari')
  assert.equal(taps(`${iPhone}Mobile/23H20`, true), 'to Safari')
})

test('browsers on Android', () => {
  assert.deepEqual(taps(`${android}Chrome/157.0.0.0 Mobile Safari/537.36`, false), ['top', 'bottom'].map((edge) => `${edge}: Three dots > Install and create shortcut > Install > Install`))
  assert.equal(taps(`${android}SamsungBrowser/30.0 Chrome/143.0.0.0 Mobile Safari/537.36`, false)[0], 'bottom: Three dots > Add page to > Home screen > Add')
  assert.equal(taps('Mozilla/5.0 (Android 16; Mobile; rv:160.0) Gecko/160.0 Firefox/160.0', false)[0], 'top: Three dots > More > Add app to Home screen > Add to home screen')
  assert.equal(taps(`${android}Chrome/157.0.0.0 Mobile Safari/537.36 EdgA/157.0`, false), 'to Chrome')
  assert.equal(taps('Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 Version/4.0 Chrome/157.0 Mobile Safari/537.36 Instagram 455', false), 'to Chrome')
})
