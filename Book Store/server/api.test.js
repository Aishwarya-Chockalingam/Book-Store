import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { createApi, ensureUser } from './app.js'
import { openDb } from './db.js'
import { decrypt, encrypt, hashPassword, loadKey, verifyPassword } from './crypto.js'

const KEY_HEX = 'ab'.repeat(32)
const key = loadKey(KEY_HEX)
const silent = () => {}

const ADDRESS = {
  firstName: 'Asha',
  lastName: 'Rao',
  address: '12 MG Road',
  email: 'asha@example.com',
  city: 'Chennai',
  pin: '600001',
  countryCode: '+91',
  phone: '9876543210',
  state: 'Tamil Nadu',
  country: 'India',
}

let db
let server
let base

before(async () => {
  db = openDb(':memory:')
  await ensureUser(db, 'seed-user', 'seed-password-1')
  const app = express()
  app.use('/api', createApi({ db, key, logger: silent, authLimit: 1000 }))
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  base = `http://127.0.0.1:${server.address().port}/api`
})

after(() => {
  server.close()
  db.close()
})

// Tiny client that keeps the session cookie.
function client() {
  let cookie = ''
  return async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0]
    const text = await res.text()
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null, set }
  }
}

test('passwords are hashed with scrypt and verified', async () => {
  const stored = await hashPassword('correct horse battery')
  assert.ok(stored.startsWith('scrypt$'))
  assert.ok(!stored.includes('correct horse'))
  assert.equal(await verifyPassword('correct horse battery', stored), true)
  assert.equal(await verifyPassword('wrong', stored), false)
})

test('AES-GCM encryption round-trips and rejects tampering', () => {
  const enc = encrypt(key, 'secret address')
  assert.ok(!enc.includes('secret'))
  assert.equal(decrypt(key, enc), 'secret address')
  const tampered = enc.slice(0, -2) + (enc.endsWith('AA') ? 'BB' : 'AA')
  assert.throws(() => decrypt(key, tampered))
})

test('register, session cookie flags, me, logout', async () => {
  const c = client()
  const reg = await c('POST', '/register', { username: 'asha', password: 'a-long-password' })
  assert.equal(reg.status, 201)
  assert.match(reg.set, /HttpOnly/i)
  assert.match(reg.set, /SameSite=Strict/i)

  const row = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('asha')
  assert.ok(row.password_hash.startsWith('scrypt$'))
  assert.ok(!row.password_hash.includes('a-long-password'))

  assert.equal((await c('GET', '/me')).json.user.username, 'asha')
  await c('POST', '/logout', {})
  assert.equal((await c('GET', '/me')).json.user, null)
})

test('register validation and duplicate usernames', async () => {
  const c = client()
  assert.equal((await c('POST', '/register', { username: 'x', password: 'a-long-password' })).status, 400)
  assert.equal((await c('POST', '/register', { username: 'valid_user', password: 'short' })).status, 400)
  assert.equal((await c('POST', '/register', { username: 'dupe', password: 'a-long-password' })).status, 201)
  assert.equal((await client()('POST', '/register', { username: 'DUPE', password: 'a-long-password' })).status, 409)
})

test('login succeeds for the seeded user, fails generically otherwise', async () => {
  const ok = await client()('POST', '/login', { username: 'seed-user', password: 'seed-password-1' })
  assert.equal(ok.status, 200)

  const badPass = await client()('POST', '/login', { username: 'seed-user', password: 'nope' })
  const noUser = await client()('POST', '/login', { username: 'ghost', password: 'nope' })
  assert.equal(badPass.status, 401)
  assert.equal(noUser.status, 401)
  assert.deepEqual(badPass.json, noUser.json)
  assert.equal(badPass.json.error, 'Authentication Failed')

  assert.equal((await client()('POST', '/login', { username: { $ne: '' }, password: 'x' })).status, 401)
  assert.equal((await client()('POST', '/login', { username: "' OR 1=1 --", password: 'x' })).status, 401)
})

test('orders require login and are priced by the server', async () => {
  assert.equal((await client()('POST', '/orders', { items: [{ id: 7, qty: 1 }], address: ADDRESS })).status, 401)

  const c = client()
  await c('POST', '/register', { username: 'buyer', password: 'a-long-password' })

  // Client-supplied price/total fields are ignored.
  const res = await c('POST', '/orders', {
    items: [
      { id: 7, qty: 1, price: 1 },
      { id: 3, qty: 1 },
    ],
    address: ADDRESS,
    coupon: 'book100',
    total: 1,
  })
  assert.equal(res.status, 201)
  // 149 + 359 = 508; tax 12% = 61; coupon -100 => 469
  assert.equal(res.json.order.price, 508)
  assert.equal(res.json.order.tax, 61)
  assert.equal(res.json.order.discount, 100)
  assert.equal(res.json.order.total, 469)

  const list = await c('GET', '/orders')
  assert.equal(list.json.orders.length, 1)
  assert.equal(list.json.orders[0].address.city, 'Chennai')
  assert.equal(list.json.orders[0].items.length, 2)

  // Address is encrypted in the database and saved to the profile.
  const raw = db.prepare('SELECT address_enc FROM orders WHERE id = ?').get(res.json.order.id)
  assert.ok(!raw.address_enc.includes('Chennai'))
  assert.equal((await c('GET', '/me')).json.address.city, 'Chennai')
})

test('orders reject bad items and bad addresses', async () => {
  const c = client()
  await c('POST', '/register', { username: 'picky', password: 'a-long-password' })
  const post = (body) => c('POST', '/orders', body)

  assert.equal((await post({ items: [], address: ADDRESS })).status, 400)
  assert.equal((await post({ items: [{ id: 999, qty: 1 }], address: ADDRESS })).status, 400)
  assert.equal((await post({ items: [{ id: 7, qty: 0 }], address: ADDRESS })).status, 400)
  assert.equal((await post({ items: [{ id: 7, qty: 11 }], address: ADDRESS })).status, 400)
  assert.equal((await post({ items: [{ id: 7, qty: 1.5 }], address: ADDRESS })).status, 400)
  assert.equal((await post({ items: [{ id: 7, qty: 1 }, { id: 7, qty: 1 }], address: ADDRESS })).status, 400)

  const bad = await post({ items: [{ id: 7, qty: 1 }], address: { ...ADDRESS, pin: '12' } })
  assert.equal(bad.status, 400)
  assert.ok(bad.json.fields.pin)
})

test("users cannot see each other's orders", async () => {
  const a = client()
  const b = client()
  await a('POST', '/register', { username: 'alice1', password: 'a-long-password' })
  await b('POST', '/register', { username: 'bob123', password: 'a-long-password' })
  await a('POST', '/orders', { items: [{ id: 1, qty: 1 }], address: ADDRESS })
  assert.equal((await a('GET', '/orders')).json.orders.length, 1)
  assert.equal((await b('GET', '/orders')).json.orders.length, 0)
})

test('reviews persist, are public to read, and need login to write', async () => {
  const c = client()
  await c('POST', '/register', { username: 'reviewer', password: 'a-long-password' })

  assert.equal((await client()('POST', '/books/7/reviews', { stars: 5, text: 'Nice' })).status, 401)
  assert.equal((await c('POST', '/books/7/reviews', { stars: 0, text: 'bad' })).status, 400)
  assert.equal((await c('POST', '/books/7/reviews', { stars: 5, text: 'x'.repeat(101) })).status, 400)
  assert.equal((await c('POST', '/books/999/reviews', { stars: 5, text: 'hi' })).status, 404)

  assert.equal((await c('POST', '/books/7/reviews', { stars: 4, text: 'Great read' })).status, 201)
  assert.equal((await c('POST', '/books/7/reviews', { stars: 5, text: 'Even better' })).status, 201)

  const list = await client()('GET', '/books/7/reviews')
  const mine = list.json.reviews.filter((r) => r.name === 'reviewer')
  assert.equal(mine.length, 1)
  assert.equal(mine[0].text, 'Even better')
})

test('reviews are returned as plain text (no markup interpretation server-side)', async () => {
  const c = client()
  await c('POST', '/register', { username: 'xss-test', password: 'a-long-password' })
  await c('POST', '/books/8/reviews', { stars: 3, text: '<img src=x onerror=alert(1)>' })
  const list = await client()('GET', '/books/8/reviews')
  assert.equal(list.headers.get('content-type').split(';')[0], 'application/json')
  assert.equal(list.json.reviews[0].text, '<img src=x onerror=alert(1)>')
})

test('cross-origin writes and non-JSON bodies are rejected', async () => {
  const c = client()
  const evil = await c('POST', '/register', { username: 'csrf-user', password: 'a-long-password' }, { origin: 'https://evil.example' })
  assert.equal(evil.status, 403)

  const res = await fetch(`${base}/login`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' })
  assert.equal(res.status, 415)
})

test('security headers, cache policy and generic errors', async () => {
  const res = await client()('GET', '/me')
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.ok(res.headers.get('x-content-type-options'))
  assert.equal(res.headers.get('x-powered-by'), null)

  const bad = await fetch(`${base}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' })
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).error, 'Invalid request')

  assert.equal((await client()('GET', '/does-not-exist')).status, 404)
})

test('failed logins are rate limited', async () => {
  const app = express()
  app.use('/api', createApi({ db, key, logger: silent, authLimit: 3 }))
  const s = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv))
  })
  try {
    const url = `http://127.0.0.1:${s.address().port}/api/login`
    const attempt = () =>
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghost', password: 'nope' }),
      })
    const statuses = []
    for (let i = 0; i < 5; i += 1) statuses.push((await attempt()).status)
    assert.deepEqual(statuses, [401, 401, 401, 429, 429])
  } finally {
    s.close()
  }
})
