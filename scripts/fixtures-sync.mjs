import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ALLOWED_DIRS = ['scenarios', 'audio', 'tts']
const MANIFEST = 'scenarios.sha256'

function parseArgs(args) {
  const options = { from: '../jarvis2.0webapi/fixtures', to: 'src/mocks/fixtures' }
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    if (flag !== '--from' && flag !== '--to') throw new Error(`Unknown argument: ${flag}`)
    const value = args[++i]
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`)
    options[flag.slice(2)] = value
  }
  return { from: resolve(process.cwd(), options.from), to: resolve(process.cwd(), options.to) }
}

function manifestPath(rel) {
  if (rel.startsWith('/') || rel.includes('\\') || /^[A-Za-z]:/.test(rel)) {
    throw new Error(`Invalid manifest path: ${rel}`)
  }
  const parts = rel.split('/')
  if (parts.some((part) => part === '' || part === '.' || part === '..')) {
    throw new Error(`Invalid manifest path: ${rel}`)
  }
  return join(...parts)
}

function verify(from) {
  const file = join(from, MANIFEST)
  if (!existsSync(file)) throw new Error(`Manifest not found: ${file}`)
  const lines = readFileSync(file, 'utf8').split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, '')
    if (line === '') continue
    const match = /^([0-9a-fA-F]{64})  (.+)$/.exec(line)
    if (!match) throw new Error(`Invalid manifest line ${i + 1}: ${line}`)
    const [, expected, rel] = match
    const source = join(from, manifestPath(rel))
    if (!existsSync(source)) throw new Error(`Missing file listed in manifest: ${rel}`)
    const actual = createHash('sha256').update(readFileSync(source)).digest('hex')
    if (actual !== expected.toLowerCase()) throw new Error(`SHA-256 mismatch: ${rel}`)
  }
}

function copyDir(source, target) {
  if (!existsSync(source)) return
  const stats = statSync(source)
  if (!stats.isDirectory()) throw new Error(`Expected a directory: ${source}`)
  mkdirSync(target, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name)
    const to = join(target, entry.name)
    if (entry.isDirectory()) copyDir(from, to)
    else if (entry.isFile()) copyFileSync(from, to)
    else throw new Error(`Unsupported file type: ${from}`)
  }
}

function main() {
  const { from, to } = parseArgs(process.argv.slice(2))
  if (!existsSync(from) || !statSync(from).isDirectory()) throw new Error(`Source not found: ${from}`)
  verify(from)
  for (const dir of ALLOWED_DIRS) copyDir(join(from, dir), join(to, dir))
}

try {
  main()
} catch (error) {
  console.error(`fixtures-sync: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
