import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { BOOKS } from '../src/books.js'
import {
  MAX_QTY,
  MAX_REVIEW,
  cleanAddress,
  computeTotals,
  validateAddress,
} from '../src/shared.js'
import { decrypt, encrypt, hashPassword, hashToken, newToken, verifyPassword } from './crypto.js'

const SESSION_COOKIE = 'sid'
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/

// Structured JSON logging. Never pass passwords, tokens or card/address data here.
export function log(level, msg, extra = {}) {
  console.log(JSON.stringify({ level, msg, time: new Date().toISOString(), ...extra }))
}

function getCookie(req, name) {
  const header = req.headers.cookie
  if (!header) return null
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim()
  }
  return null
}

// Create a user if missing (used to seed the demo account from environment variables).
export async function ensureUser(db, username, password) {
  if (!username || !password) return false
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return false
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(
    username,
    await hashPassword(password),
  )
  return true
}

export function createApi({
  db,
  key,
  secureCookies = false,
  sessionHours = 8,
  authLimit = 20,
  apiLimit = 300,
  logger = log,
}) {
  const router = express.Router()

  const tooMany = (req, res) => {
    logger('warn', 'rate limit exceeded', { path: req.path, ip: req.ip })
    res.status(429).json({ error: 'Too many requests. Please try again later.' })
  }
  const limiterBase = { standardHeaders: 'draft-7', legacyHeaders: false, handler: tooMany }
  const apiLimiter = rateLimit({ ...limiterBase, windowMs: 60 * 1000, limit: apiLimit })
  // Only failed logins count towards the limit; every registration attempt counts.
  const loginLimiter = rateLimit({
    ...limiterBase,
    windowMs: 15 * 60 * 1000,
    limit: authLimit,
    skipSuccessfulRequests: true,
  })
  const registerLimiter = rateLimit({ ...limiterBase, windowMs: 15 * 60 * 1000, limit: authLimit })

  router.use(helmet())
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.use(apiLimiter)
  router.use(express.json({ limit: '10kb' }))

  // CSRF defence in depth (cookie is also SameSite=Strict): writes must be same-origin JSON.
  router.use((req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const origin = req.get('origin')
    if (origin) {
      let host
      try {
        host = new URL(origin).host
      } catch {
        return res.status(403).json({ error: 'Forbidden' })
      }
      if (host !== req.get('host')) return res.status(403).json({ error: 'Forbidden' })
    }
    if (!req.is('application/json')) return res.status(415).json({ error: 'Unsupported request' })
    return next()
  })

  // ---- sessions ----
  const sessionLookup = db.prepare(
    `SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: secureCookies,
    path: '/',
  }

  router.use((req, res, next) => {
    const token = getCookie(req, SESSION_COOKIE)
    req.user = token ? (sessionLookup.get(hashToken(token), Date.now()) ?? null) : null
    next()
  })

  const requireUser = (req, res, next) =>
    req.user ? next() : res.status(401).json({ error: 'Authentication required' })

  function startSession(res, userId) {
    const token = newToken()
    const ttl = sessionHours * 60 * 60 * 1000
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
      hashToken(token),
      userId,
      Date.now() + ttl,
    )
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: ttl })
  }

  function savedAddress(userId) {
    const row = db.prepare('SELECT address_enc FROM users WHERE id = ?').get(userId)
    if (!row?.address_enc) return null
    try {
      return JSON.parse(decrypt(key, row.address_enc))
    } catch {
      logger('error', 'could not decrypt saved address', { userId })
      return null
    }
  }

  // ---- auth ----
  let dummyHash
  const getDummyHash = () => (dummyHash ??= hashPassword('not-a-real-password'))

  router.post('/register', registerLimiter, async (req, res) => {
    const { username, password } = req.body ?? {}
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3-30 characters: letters, numbers, dot, dash or underscore',
      })
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be 8-128 characters' })
    }
    const hash = await hashPassword(password)
    try {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
        .run(username, hash)
      startSession(res, Number(lastInsertRowid))
      logger('info', 'user registered', { userId: Number(lastInsertRowid) })
      return res.status(201).json({ user: { username }, address: null })
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Username already taken' })
      }
      throw err
    }
  })

  router.post('/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body ?? {}
    const wellFormed =
      typeof username === 'string' &&
      typeof password === 'string' &&
      username.length <= 64 &&
      password.length <= 128
    const user = wellFormed
      ? db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username)
      : undefined
    // Always run a hash comparison so unknown users take about as long as known ones.
    const valid = await verifyPassword(
      wellFormed ? password : '',
      user?.password_hash ?? (await getDummyHash()),
    )
    if (!wellFormed || !user || !valid) {
      logger('warn', 'login failed', { ip: req.ip })
      return res.status(401).json({ error: 'Authentication Failed' })
    }
    startSession(res, user.id)
    logger('info', 'login succeeded', { userId: user.id })
    return res.json({ user: { username: user.username }, address: savedAddress(user.id) })
  })

  router.post('/logout', (req, res) => {
    const token = getCookie(req, SESSION_COOKIE)
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
    res.clearCookie(SESSION_COOKIE, cookieOptions)
    res.json({ ok: true })
  })

  router.get('/me', (req, res) => {
    if (!req.user) return res.json({ user: null, address: null })
    return res.json({ user: { username: req.user.username }, address: savedAddress(req.user.id) })
  })

  // ---- orders ----
  router.post('/orders', requireUser, (req, res) => {
    const { items, address, coupon } = req.body ?? {}
    if (!Array.isArray(items) || items.length === 0 || items.length > BOOKS.length) {
      return res.status(400).json({ error: 'Invalid order' })
    }
    const seen = new Set()
    const lines = []
    for (const item of items) {
      const book = BOOKS.find((b) => b.id === item?.id)
      const qty = item?.qty
      if (!book || seen.has(book.id) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
        return res.status(400).json({ error: 'Invalid order' })
      }
      seen.add(book.id)
      lines.push({ id: book.id, qty, price: book.price }) // price always comes from the server catalog
    }
    const addr = cleanAddress(address)
    const fields = validateAddress(addr)
    if (Object.keys(fields).length) return res.status(400).json({ error: 'Invalid address', fields })

    const totals = computeTotals(lines, coupon)
    const addressEnc = encrypt(key, JSON.stringify(addr))

    const place = db.transaction(() => {
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO orders (user_id, price, tax, discount, total, address_enc)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(req.user.id, totals.price, totals.tax, totals.discount, totals.total, addressEnc)
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, book_id, qty, unit_price) VALUES (?, ?, ?, ?)',
      )
      for (const l of lines) insertItem.run(lastInsertRowid, l.id, l.qty, l.price)
      db.prepare('UPDATE users SET address_enc = ? WHERE id = ?').run(addressEnc, req.user.id)
      return Number(lastInsertRowid)
    })
    const id = place()
    logger('info', 'order placed', { orderId: id, userId: req.user.id })
    return res.status(201).json({
      order: {
        id,
        price: totals.price,
        tax: totals.tax,
        discount: totals.discount,
        total: totals.total,
        items: lines.map(({ id: bookId, qty, price }) => ({ id: bookId, qty, price })),
      },
    })
  })

  router.get('/orders', requireUser, (req, res) => {
    const orders = db
      .prepare(
        `SELECT id, price, tax, discount, total, address_enc, created_at
         FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 100`,
      )
      .all(req.user.id)
    const itemsOf = db.prepare(
      'SELECT book_id AS id, qty, unit_price AS price FROM order_items WHERE order_id = ?',
    )
    res.json({
      orders: orders.map((o) => {
        let address = null
        try {
          address = JSON.parse(decrypt(key, o.address_enc))
        } catch {
          logger('error', 'could not decrypt order address', { orderId: o.id })
        }
        return {
          id: o.id,
          createdAt: o.created_at,
          price: o.price,
          tax: o.tax,
          discount: o.discount,
          total: o.total,
          address,
          items: itemsOf.all(o.id),
        }
      }),
    })
  })

  // ---- reviews ----
  const bookIdOf = (req) => {
    const id = Number(req.params.id)
    return Number.isInteger(id) && BOOKS.some((b) => b.id === id) ? id : null
  }

  router.get('/books/:id/reviews', (req, res) => {
    const bookId = bookIdOf(req)
    if (!bookId) return res.status(404).json({ error: 'Not found' })
    const reviews = db
      .prepare(
        `SELECT u.username AS name, r.stars, r.text, r.created_at AS createdAt
         FROM reviews r JOIN users u ON u.id = r.user_id
         WHERE r.book_id = ? ORDER BY r.id DESC LIMIT 50`,
      )
      .all(bookId)
    return res.json({ reviews })
  })

  // One review per user per book: posting again updates it.
  router.post('/books/:id/reviews', requireUser, (req, res) => {
    const bookId = bookIdOf(req)
    if (!bookId) return res.status(404).json({ error: 'Not found' })
    const { stars, text } = req.body ?? {}
    const body = typeof text === 'string' ? text.trim() : ''
    if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !body || body.length > MAX_REVIEW) {
      return res.status(400).json({ error: 'Invalid review' })
    }
    db.prepare(
      `INSERT INTO reviews (book_id, user_id, stars, text) VALUES (?, ?, ?, ?)
       ON CONFLICT (book_id, user_id)
       DO UPDATE SET stars = excluded.stars, text = excluded.text, created_at = datetime('now')`,
    ).run(bookId, req.user.id, stars, body)
    return res.status(201).json({ review: { name: req.user.username, stars, text: body } })
  })

  router.use((req, res) => res.status(404).json({ error: 'Not found' }))

  // eslint-disable-next-line no-unused-vars
  router.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request' })
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large' })
    logger('error', 'unhandled error', { path: req.path, message: err.message, stack: err.stack })
    return res.status(500).json({ error: 'Something went wrong' })
  })

  return router
}
