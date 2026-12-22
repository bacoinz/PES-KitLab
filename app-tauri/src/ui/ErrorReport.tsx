/**
 * Error report: what the user can copy, send to the Discord or attach to a GitHub issue. Opened from the red toast
 * ("Relatório de erro") and, after a crash or an unexpected close, by itself on the next start.
 */
import { useState } from 'react'
import { create } from 'zustand'
import { recentErrors } from '../errlog'
import { getLang } from '../i18n'
import { useApp } from '../state'

const REPO = 'https://github.com/bacoinz/PES-KitLab'
const DISCORD = 'https://discord.gg/Y9vFzueQWw'

export const useReport = create<{ text: string | null; crash: boolean; set: (text: string | null, crash?: boolean) => void }>((set) => ({
  text: null, crash: false, set: (text, crash = false) => set({ text, crash })
}))

/** The report of an error the user saw (the text is what the app showed, in the language of the interface). */
export async function openErrorReport(error: string): Promise<void> {
  const s = useApp.getState()
  const version = await window.kc.getVersion().catch(() => '?')
  const lines = [
    `PES KitLab ${version}`,
    `Interface language: ${getLang()} · ${navigator.language} · ${navigator.userAgent}`,
    `Game: ${s.status ? `${s.teams.length} teams` : 'not loaded'} · view: ${s.view}`,
    `Time: ${new Date().toISOString()}`,
    '', 'Error:', error,
    '', 'Recent errors of this session:', ...recentErrors()
  ]
  useReport.getState().set(lines.join('\n'))
}

/** At start: a crash or an unexpected close of the last run leaves its report to show. */
export async function checkPendingReport(): Promise<void> {
  const t = await window.kc.takePendingReport().catch(() => null)
  if (t) useReport.getState().set(t, true)
}

const MAX_URL_BODY = 5500

export function ErrorReportModal(): JSX.Element | null {
  const { text, crash, set } = useReport()
  const [note, setNote] = useState('')
  if (text == null) return null
  const copy = async (): Promise<boolean> => { try { await navigator.clipboard.writeText(text); return true } catch { return false } }
  const github = async (): Promise<void> => {
    const first = text.split('\n').find((l) => l && !l.startsWith('PES KitLab')) ?? ''
    const title = `${crash ? 'Crash' : 'Error'}: ${first.replace(/^(Error:|Crash.*)$/, '').slice(0, 80)}`.trim()
    const body = (text.length > MAX_URL_BODY ? text.slice(0, MAX_URL_BODY) + '\n…(cut: paste the full report from the clipboard)' : text)
    const ok = await copy()
    setNote(ok ? 'Relatório completo copiado' : '')
    void window.kc.openPath(`${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('```\n' + body + '\n```')}`)
  }
  const discord = async (): Promise<void> => {
    setNote((await copy()) ? 'Relatório copiado: cola-o no Discord' : '')
    void window.kc.openPath(DISCORD)
  }
  const file = async (): Promise<void> => {
    const p = await window.kc.saveReport(text).catch(() => '')
    if (p) { setNote(p); void window.kc.openPath(p.replace(/[\\/][^\\/]*$/, '')) }
  }
  return (
    <div className="modal-bg" onPointerDown={() => set(null)}>
      <div className="modal wide" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><b>{crash ? 'A app fechou inesperadamente' : 'Relatório de erro'}</b></div>
        <div className="wm-intro">
          {crash && <div><b>Da última vez a app não fechou como devia.</b></div>}
          Este relatório não inclui o teu nome nem os teus ficheiros, mas pode ter caminhos de pastas: revê antes de enviar. Copia-o para o Discord ou cria um issue no GitHub.
        </div>
        <textarea readOnly value={text} style={{ margin: '0 16px', height: 280, fontFamily: 'monospace', fontSize: 12 }} onFocus={(e) => e.currentTarget.select()} />
        {note && <div className="muted small" style={{ padding: '6px 16px 0' }}>{note}</div>}
        <div className="modal-foot">
          <button className="btn ghost" onClick={() => set(null)}>Fechar</button>
          <div className="grow" />
          <button className="btn" onClick={() => void file()}>Guardar ficheiro</button>
          <button className="btn" onClick={() => void copy().then((ok) => setNote(ok ? 'Relatório copiado' : ''))}>Copiar</button>
          <button className="btn" onClick={() => void discord()}>Enviar no Discord</button>
          <button className="btn primary" onClick={() => void github()}>Criar issue no GitHub</button>
        </div>
      </div>
    </div>
  )
}
