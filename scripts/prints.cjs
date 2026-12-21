// Tira os prints do README com dados de mentira, em janelas escondidas.
// Uso: npx electron-vite build && npx electron scripts/prints.cjs [filtro]
const { app, BrowserWindow } = require('electron')
const { writeFileSync, mkdirSync, mkdtempSync } = require('fs')
const { join } = require('path')
const os = require('os')

const OUT = process.env.OUT || join(__dirname, '../docs/prints')
const PAGE = join(__dirname, '../out/renderer/index.html')
const only = process.argv[2]
const dia = '2026-12-21T16:20:00'
const noite = '2026-12-21T23:30:00'

const aviso = (kind, level, durationSec, vars) => ({ id: 'print', kind, level, durationSec, vars, primary: true })
const AVISOS = {
  dormir: [noite, aviso('bedtime', 'overlay', 0, { fase: 'now', hora: '23:30' })],
  limite: [dia, aviso('daylimit', 'overlay', 0, { tempo: '5h 12m', limite: '5h' })],
  pausa: [dia, aviso('long', 'overlay', 300, {})],
  jogo: [dia, aviso('game', 'overlay', 0, { fase: 'nag', tempo: '2h 40m' })]
}

// Fora do README; dá para tirar pedindo pelo nome.
const SOBRA = ['aero-dormir', 'aero-jogo', 'aero-rotina', 'papel-limite', 'papel-pausa']
const shots = []
for (const tema of ['aero', 'papel']) {
  shots.push({ nome: `${tema}-hoje`, tema, hora: dia, w: 1240, h: 800 })
  shots.push({ nome: `${tema}-rotina`, tema, hora: dia, w: 1240, h: 800, pagina: 'Rotina' })
  for (const [k, [hora, notice]] of Object.entries(AVISOS)) shots.push({ nome: `${tema}-${k}`, tema, hora, notice, rota: 'overlay', w: 1280, h: 720 })
  shots.push({ nome: `${tema}-toast`, tema, hora: dia, rota: 'toast', w: 470, h: 230, notice: aviso('long', 'toast', 30, { fase: 'soon', seg: '30' }) })
}
for (const tema of ['papel-noite', 'pixel', 'neo-brutal']) shots.push({ nome: `${tema}-hoje`, tema, hora: dia, w: 1240, h: 800 })

app.setPath('userData', mkdtempSync(join(os.tmpdir(), 'fdb-prints-')))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shoot(s) {
  const win = new BrowserWindow({ show: false, width: s.w, height: s.h, frame: false, transparent: true, webPreferences: { backgroundThrottling: false } })
  await win.loadURL('about:blank')
  const d = win.webContents.debugger
  d.attach()
  await d.sendCommand('Page.enable')
  await d.sendCommand('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 1.5, mobile: false })
  await d.sendCommand('Page.addScriptToEvaluateOnNewDocument', {
    source: `{
      const R = Date, off = new R(${JSON.stringify(s.hora)}).getTime() - R.now()
      window.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off) } static now() { return R.now() + off } }
      Math.random = () => 0
      window.__fdbDemo = ${JSON.stringify({ settings: { themeId: s.tema, language: 'pt-BR', soundOn: false }, notice: s.notice })}
      localStorage.setItem('fdb.update.skip', '0.6.0')
    }`
  })
  await win.loadFile(PAGE, s.rota ? { hash: `/${s.rota}` } : undefined)
  await sleep(1500)
  if (s.pagina) await win.webContents.executeJavaScript(`[...document.querySelectorAll('.fdb-nav-item')].find((b) => b.textContent.includes(${JSON.stringify(s.pagina)})).click()`)
  await sleep(1300)
  const png = s.rota === 'toast'
  if (process.env.VERBOSE) console.log('capturando', s.nome)
  const r = await d.sendCommand('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 90 })
  writeFileSync(join(OUT, `${s.nome}.${png ? 'png' : 'jpg'}`), Buffer.from(r.data, 'base64'))
  win.destroy()
}

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  mkdirSync(OUT, { recursive: true })
  const list = shots.filter((s) => (only ? s.nome.includes(only) : !SOBRA.includes(s.nome)))
  for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map((s) => shoot(s).catch((e) => console.log(s.nome, e.message))))
  app.exit(0)
})
