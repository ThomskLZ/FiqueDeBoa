// Temas de fora: pastas em %APPDATA%\FiqueDeBoa\themes\<pasta>\ com theme.json (+ theme.css, theme.js, imagens, sons).
// Servidos pelo protocolo fdb-theme://<pasta>/<arquivo>, então url('fundo.jpg') no CSS funciona como num site.
// theme.js roda código: só carrega depois que a pessoa confia naquele arquivo exato (hash).
import { app, dialog, protocol, shell, type BrowserWindow } from 'electron'
import { createHash } from 'crypto'
import { execFile } from 'child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, watch, writeFileSync, type FSWatcher } from 'fs'
import { tmpdir } from 'os'
import { basename, dirname, join, relative, resolve, sep } from 'path'
import type { ExternalTheme, ThemeImportResult } from '../shared/types'
import guide from '../../docs/COMO-FAZER-TEMA.md?raw'
import exampleJson from '../../docs/tema-exemplo/theme.json?raw'
import exampleCss from '../../docs/tema-exemplo/theme.css?raw'
import exampleJs from '../../docs/tema-exemplo/theme.js?raw'

export const SCHEME = 'fdb-theme'
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])

const dir = (): string => join(app.getPath('userData'), 'themes')
const trustFile = (): string => join(app.getPath('userData'), 'themes-trust.json')
const SAFE_ID = /^[a-z0-9][a-z0-9-_]{0,40}$/i
const MIME: Record<string, string> = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webm: 'video/webm',
  mp4: 'video/mp4',
  ogg: 'audio/ogg',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf'
}

function readTrust(): Record<string, string> {
  try {
    return JSON.parse(readFileSync(trustFile(), 'utf8'))
  } catch {
    return {}
  }
}

const hashOf = (text: string): string => createHash('sha256').update(text).digest('hex')

/** Escreve o guia e o exemplo na pasta (sempre atualizados com o app). Pastas com "_" não viram tema. */
function seed(): void {
  const root = dir()
  mkdirSync(join(root, '_exemplo'), { recursive: true })
  writeFileSync(join(root, 'COMO-FAZER-TEMA.md'), guide)
  writeFileSync(join(root, '_exemplo', 'theme.json'), exampleJson)
  writeFileSync(join(root, '_exemplo', 'theme.css'), exampleCss)
  writeFileSync(join(root, '_exemplo', 'theme.js'), exampleJs)
}

export function listThemes(): ExternalTheme[] {
  const root = dir()
  if (!existsSync(root)) return []
  const trust = readTrust()
  const out: ExternalTheme[] = []
  for (const folder of readdirSync(root)) {
    if (folder.startsWith('_') || folder.startsWith('.') || !SAFE_ID.test(folder)) continue
    const base = join(root, folder)
    const manifestPath = join(base, 'theme.json')
    if (!existsSync(manifestPath)) continue
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
      const jsPath = join(base, 'theme.js')
      const js = existsSync(jsPath) ? readFileSync(jsPath, 'utf8') : null
      const stamp = Math.max(...['theme.json', 'theme.css', 'theme.js'].map((f) => (existsSync(join(base, f)) ? statSync(join(base, f)).mtimeMs : 0)))
      out.push({
        folder,
        manifest,
        hasCss: existsSync(join(base, 'theme.css')),
        hasJs: js != null,
        trusted: js != null && trust[folder] === hashOf(js),
        stamp: Math.round(stamp)
      })
    } catch (e) {
      out.push({ folder, manifest: null, hasCss: false, hasJs: false, trusted: false, stamp: 0, error: String((e as Error).message) })
    }
  }
  return out
}

export function trustTheme(folder: string): void {
  if (!SAFE_ID.test(folder)) return
  const js = join(dir(), folder, 'theme.js')
  if (!existsSync(js)) return
  const trust = readTrust()
  trust[folder] = hashOf(readFileSync(js, 'utf8'))
  writeFileSync(trustFile(), JSON.stringify(trust, null, 2))
}

export function openThemesFolder(): void {
  seed()
  void shell.openPath(dir())
}

const unzip = (zip: string, to: string): Promise<void> =>
  new Promise((ok, fail) => execFile('tar', ['-xf', zip, '-C', to], { windowsHide: true }, (err) => (err ? fail(err) : ok())))

/** Acha a pasta que tem o theme.json (o .zip pode ter uma pasta por fora). */
function findThemeRoot(base: string, depth = 0): string | null {
  if (existsSync(join(base, 'theme.json'))) return base
  if (depth > 2) return null
  for (const f of readdirSync(base)) {
    const p = join(base, f)
    if (statSync(p).isDirectory()) {
      const r = findThemeRoot(p, depth + 1)
      if (r) return r
    }
  }
  return null
}

export async function importTheme(win: BrowserWindow | null): Promise<ThemeImportResult> {
  const opts = {
    title: 'Importar tema',
    filters: [{ name: 'Tema do FiqueDeBoa', extensions: ['zip', 'json'] }],
    properties: ['openFile' as const]
  }
  const pick = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
  if (pick.canceled || !pick.filePaths[0]) return { ok: false, reason: 'canceled' }
  const file = pick.filePaths[0]
  let src: string | null
  let temp: string | null = null
  try {
    if (file.toLowerCase().endsWith('.zip')) {
      temp = mkdtempSync(join(tmpdir(), 'fdb-theme-'))
      await unzip(file, temp)
      src = findThemeRoot(temp)
    } else {
      src = dirname(file)
    }
    if (!src) return { ok: false, reason: 'no-manifest' }
    const manifest = JSON.parse(readFileSync(join(src, 'theme.json'), 'utf8'))
    const wanted = String(manifest.id ?? basename(src))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .slice(0, 40)
    const folder = SAFE_ID.test(wanted) ? wanted : `tema-${Date.now()}`
    const dest = join(dir(), folder)
    if (resolve(src) !== resolve(dest)) {
      rmSync(dest, { recursive: true, force: true })
      mkdirSync(dirname(dest), { recursive: true })
      cpSync(src, dest, { recursive: true })
    }
    return { ok: true, folder }
  } catch (e) {
    return { ok: false, reason: 'invalid', detail: String((e as Error).message) }
  } finally {
    if (temp) rmSync(temp, { recursive: true, force: true })
  }
}

let watcher: FSWatcher | null = null
let timer: NodeJS.Timeout | null = null

/** Serve os arquivos dos temas e avisa as janelas quando algo muda na pasta (recarrega na hora). */
export function startThemes(onChange: () => void): void {
  seed()
  protocol.handle(SCHEME, (req) => {
    const url = new URL(req.url)
    const root = resolve(dir())
    const file = resolve(root, decodeURIComponent(url.hostname), decodeURIComponent(url.pathname).replace(/^\/+/, ''))
    if (!file.startsWith(root + sep) || relative(root, file).startsWith('_') || !existsSync(file)) return new Response('not found', { status: 404 })
    const ext = file.slice(file.lastIndexOf('.') + 1).toLowerCase()
    return new Response(readFileSync(file), {
      headers: { 'content-type': MIME[ext] ?? 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }
    })
  })
  try {
    watcher = watch(dir(), { recursive: true }, (_e, name) => {
      if (name && String(name).startsWith('_')) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(onChange, 250)
    })
  } catch {
    watcher = null
  }
}

export function stopThemes(): void {
  watcher?.close()
}
