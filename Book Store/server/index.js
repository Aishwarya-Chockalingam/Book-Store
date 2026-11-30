import { loadEnvFile } from 'node:process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import express from 'express'
import { createApi, ensureUser, log } from './app.js'
import { openDb } from './db.js'
import { loadKey } from './crypto.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envFile = resolve(root, '.env.local')
if (existsSync(envFile)) loadEnvFile(envFile)

const { DATA_KEY, DB_PATH, API_PORT, LOGIN_USERNAME, LOGIN_PASSWORD, NODE_ENV } = process.env

let key
try {
  key = loadKey(DATA_KEY)
} catch (err) {
  log('error', 'startup failed', { message: err.message })
  console.error('Set DATA_KEY in .env.local. Generate one with:')
  console.error('  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"')
  process.exit(1)
}

// Default lives in a "*.local" folder, which the project's .gitignore already excludes.
const db = openDb(resolve(root, DB_PATH || 'bookstore.local/bookstore.db'))

if (await ensureUser(db, LOGIN_USERNAME, LOGIN_PASSWORD)) {
  log('info', 'seeded demo user', { username: LOGIN_USERNAME })
}

const app = express()
app.disable('x-powered-by')
app.use('/api', createApi({ db, key, secureCookies: NODE_ENV === 'production' }))

const port = Number(API_PORT) || 3001
// Bind to loopback only; Vite proxies /api here during development.
const server = app.listen(port, '127.0.0.1', () => {
  log('info', 'api listening', { host: '127.0.0.1', port })
})

const shutdown = () => {
  server.close(() => {
    db.close()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
