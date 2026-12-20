// SQLite local: %APPDATA%\FiqueDeBoa\data.db
import Database from 'better-sqlite3'
import { app as electronApp } from 'electron'
import { join } from 'node:path'
import type { AppUsage, Category, DebugSpan, KnownApp, TimelineSegment } from '../shared/types'

let db: Database.Database

const MIGRATIONS: string[] = [
  `CREATE TABLE app (
     id INTEGER PRIMARY KEY,
     exe TEXT NOT NULL UNIQUE,
     path TEXT,
     name TEXT NOT NULL,
     category TEXT NOT NULL DEFAULT 'neutro',
     icon TEXT
   );
   CREATE TABLE span (
     id INTEGER PRIMARY KEY,
     app_id INTEGER REFERENCES app(id),
     title TEXT,
     afk INTEGER NOT NULL DEFAULT 0,
     start_ts INTEGER NOT NULL,
     end_ts INTEGER NOT NULL
   );
   CREATE INDEX span_start ON span(start_ts);
   CREATE INDEX span_end ON span(end_ts);
   CREATE TABLE event (
     id INTEGER PRIMARY KEY,
     ts INTEGER NOT NULL,
     kind TEXT NOT NULL,
     data TEXT
   );`
]

// Sugestão inicial de categoria pelo nome do executável (o usuário pode mudar).
const CATEGORY_HINTS: Record<string, Category> = {
  'code.exe': 'produtivo',
  'cursor.exe': 'produtivo',
  'devenv.exe': 'produtivo',
  'blender.exe': 'produtivo',
  'figma.exe': 'produtivo',
  'photoshop.exe': 'produtivo',
  'illustrator.exe': 'produtivo',
  'aseprite.exe': 'produtivo',
  'krita.exe': 'produtivo',
  'fl64.exe': 'produtivo',
  'windowsterminal.exe': 'produtivo',
  'claude.exe': 'produtivo',
  'notion.exe': 'produtivo',
  'obsidian.exe': 'produtivo',
  'winword.exe': 'produtivo',
  'excel.exe': 'produtivo',
  'discord.exe': 'distracao',
  'steam.exe': 'jogo',
  'steamwebhelper.exe': 'jogo',
  'epicgameslauncher.exe': 'jogo',
  'riotclientservices.exe': 'jogo',
  'leagueclient.exe': 'jogo',
  'league of legends.exe': 'jogo',
  'valorant-win64-shipping.exe': 'jogo',
  'cs2.exe': 'jogo',
  'minecraft.exe': 'jogo',
  'javaw.exe': 'neutro',
  'robloxplayerbeta.exe': 'jogo',
  'fortniteclient-win64-shipping.exe': 'jogo',
  'battle.net.exe': 'jogo',
  'tiktok.exe': 'distracao',
  'whatsapp.exe': 'distracao',
  'telegram.exe': 'distracao'
}

export function openDb(): void {
  db = new Database(join(electronApp.getPath('userData'), 'data.db'))
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  const version = db.pragma('user_version', { simple: true }) as number
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v])
      db.pragma(`user_version = ${v + 1}`)
    })()
  }
}

export function closeDb(): void {
  db?.close()
}

const FRIENDLY: Record<string, string> = {
  'code.exe': 'VS Code',
  'chrome.exe': 'Chrome',
  'msedge.exe': 'Edge',
  'firefox.exe': 'Firefox',
  'explorer.exe': 'Explorador de Arquivos',
  'windowsterminal.exe': 'Terminal',
  'fl64.exe': 'FL Studio',
  'godot.exe': 'Godot',
  'winword.exe': 'Word',
  'excel.exe': 'Excel',
  'applicationframehost.exe': 'App da Store'
}

function prettyName(exe: string): string {
  const known = FRIENDLY[exe.toLowerCase()]
  if (known) return known
  const base = exe.replace(/\.exe$/i, '')
  return base.charAt(0).toUpperCase() + base.slice(1)
}

const appIdCache = new Map<string, number>()

export function ensureApp(exe: string, path: string | null): number {
  const key = exe.toLowerCase()
  const cached = appIdCache.get(key)
  if (cached) return cached
  const row = db.prepare('SELECT id FROM app WHERE exe = ?').get(key) as { id: number } | undefined
  let id: number
  if (row) id = row.id
  else {
    const info = db
      .prepare('INSERT INTO app (exe, path, name, category) VALUES (?, ?, ?, ?)')
      .run(key, path, prettyName(exe), CATEGORY_HINTS[key] ?? 'neutro')
    id = Number(info.lastInsertRowid)
  }
  appIdCache.set(key, id)
  return id
}

const nameCache = new Map<number, string>()

export function appName(id: number): string {
  let n = nameCache.get(id)
  if (!n) {
    n = (db.prepare('SELECT name FROM app WHERE id = ?').get(id) as { name: string } | undefined)?.name ?? '?'
    nameCache.set(id, n)
  }
  return n
}

export function appsWithoutIcon(): { id: number; path: string }[] {
  return db.prepare('SELECT id, path FROM app WHERE icon IS NULL AND path IS NOT NULL').all() as {
    id: number
    path: string
  }[]
}

export function setAppIcon(id: number, icon: string): void {
  db.prepare('UPDATE app SET icon = ? WHERE id = ?').run(icon, id)
}

export function setAppName(id: number, name: string): void {
  db.prepare('UPDATE app SET name = ? WHERE id = ?').run(name, id)
}

export function setCategory(exe: string, category: Category): void {
  db.prepare('UPDATE app SET category = ? WHERE exe = ?').run(category, exe.toLowerCase())
}

export function insertSpan(appId: number | null, title: string | null, afk: boolean, start: number, end: number): number {
  const info = db
    .prepare('INSERT INTO span (app_id, title, afk, start_ts, end_ts) VALUES (?, ?, ?, ?, ?)')
    .run(appId, title, afk ? 1 : 0, start, end)
  return Number(info.lastInsertRowid)
}

export function updateSpanEnd(id: number, end: number): void {
  db.prepare('UPDATE span SET end_ts = ? WHERE id = ?').run(end, id)
}

export function logEvent(kind: string, data?: unknown): void {
  db.prepare('INSERT INTO event (ts, kind, data) VALUES (?, ?, ?)').run(
    Date.now(),
    kind,
    data === undefined ? null : JSON.stringify(data)
  )
}

interface SpanRow {
  exe: string | null
  name: string | null
  category: Category | null
  icon: string | null
  afk: number
  start_ts: number
  end_ts: number
}

function spansBetween(from: number, to: number): SpanRow[] {
  return db
    .prepare(
      `SELECT a.exe, a.name, a.category, a.icon, s.afk, s.start_ts, s.end_ts
         FROM span s LEFT JOIN app a ON a.id = s.app_id
        WHERE s.end_ts > ? AND s.start_ts < ?
        ORDER BY s.start_ts`
    )
    .all(from, to) as SpanRow[]
}

export function dayStats(from: number, to: number): { totalActiveMs: number; apps: AppUsage[]; timeline: TimelineSegment[] } {
  const rows = spansBetween(from, to)
  const byApp = new Map<string, AppUsage>()
  let total = 0
  const timeline: TimelineSegment[] = []

  for (const r of rows) {
    const start = Math.max(r.start_ts, from)
    const end = Math.min(r.end_ts, to)
    if (end <= start) continue
    const afk = r.afk === 1 || !r.exe
    if (!afk) {
      const ms = end - start
      total += ms
      const u = byApp.get(r.exe!) ?? {
        exe: r.exe!,
        name: r.name ?? r.exe!,
        category: r.category ?? 'neutro',
        ms: 0,
        icon: r.icon
      }
      u.ms += ms
      byApp.set(r.exe!, u)
    }
    // Linha do tempo: junta blocos seguidos do mesmo app (ignora troca de título).
    const exe = afk ? null : r.exe
    const category = afk ? 'afk' : (r.category ?? 'neutro')
    const last = timeline[timeline.length - 1]
    if (last && last.exe === exe && last.category === category && start - last.end < 5000) {
      last.end = end
    } else {
      timeline.push({ start, end, exe, category })
    }
  }

  // Blocos muito curtos (< 20 s) viram parte do vizinho, para a linha não virar poeira.
  const compact: TimelineSegment[] = []
  for (const seg of timeline) {
    const prev = compact[compact.length - 1]
    if (prev && seg.end - seg.start < 20_000 && seg.start - prev.end < 5000) {
      prev.end = seg.end
    } else {
      compact.push({ ...seg })
    }
  }

  const apps = [...byApp.values()].sort((a, b) => b.ms - a.ms)
  return { totalActiveMs: total, apps, timeline: compact }
}

export function lastSpans(limit: number): DebugSpan[] {
  const rows = db
    .prepare(
      `SELECT s.id, a.exe, s.title, s.afk, s.start_ts, s.end_ts
         FROM span s LEFT JOIN app a ON a.id = s.app_id
        ORDER BY s.id DESC LIMIT ?`
    )
    .all(limit) as { id: number; exe: string | null; title: string | null; afk: number; start_ts: number; end_ts: number }[]
  return rows.map((r) => ({ id: r.id, exe: r.exe, title: r.title, afk: r.afk === 1, start: r.start_ts, end: r.end_ts }))
}

export function categoryOf(exe: string): Category | null {
  const row = db.prepare('SELECT category FROM app WHERE exe = ?').get(exe) as { category: Category } | undefined
  return row?.category ?? null
}

export function knownApps(): KnownApp[] {
  return db.prepare('SELECT exe, name, icon, category FROM app ORDER BY name COLLATE NOCASE').all() as KnownApp[]
}

/** Tempo ativo desde `from`, por app e por categoria. */
export function usageSince(from: number, now = Date.now()): { byExe: Map<string, number>; byCat: Map<string, number>; names: Map<string, string> } {
  const rows = db
    .prepare(
      `SELECT a.exe, a.name, a.category, SUM(MIN(s.end_ts, ?) - MAX(s.start_ts, ?)) AS ms
         FROM span s JOIN app a ON a.id = s.app_id
        WHERE s.afk = 0 AND s.end_ts > ?
        GROUP BY a.exe`
    )
    .all(now, from, from) as { exe: string; name: string; category: Category; ms: number }[]
  const byExe = new Map<string, number>()
  const byCat = new Map<string, number>()
  const names = new Map<string, string>()
  for (const r of rows) {
    byExe.set(r.exe, r.ms)
    names.set(r.exe, r.name)
    byCat.set(r.category, (byCat.get(r.category) ?? 0) + r.ms)
  }
  return { byExe, byCat, names }
}
