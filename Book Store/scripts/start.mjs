// Starts the API (127.0.0.1:3001) and the Vite dev server (127.0.0.1:5173) together.
import { spawn } from 'node:child_process'

const commands = [
  ['api', process.execPath, ['server/index.js']],
  ['web', process.execPath, ['node_modules/vite/bin/vite.js']],
]

const children = commands.map(([name, cmd, args]) => {
  const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] })
  const prefix = (stream, out) =>
    stream.on('data', (d) =>
      String(d)
        .split('\n')
        .filter(Boolean)
        .forEach((line) => out.write(`[${name}] ${line}\n`)),
    )
  prefix(child.stdout, process.stdout)
  prefix(child.stderr, process.stderr)
  child.on('exit', (code) => {
    console.error(`[${name}] exited with code ${code}`)
    stop(code ?? 1)
  })
  return child
})

function stop(code = 0) {
  children.forEach((c) => c.kill())
  process.exit(code)
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
