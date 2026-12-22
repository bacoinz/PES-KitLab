/** The errors of this session, newest last: they go into the error report (ui/ErrorReport.tsx) and into the session log
 *  on disk, which is what a crash report is made from the next time the app starts. */
const recent: string[] = []

export function recordError(text: string): void {
  const line = `${new Date().toISOString().slice(11, 19)} ${text}`.slice(0, 1500)
  recent.push(line)
  if (recent.length > 20) recent.shift()
  void window.kc?.logError(text.slice(0, 1500)).catch(() => undefined)
}

export const recentErrors = (): string[] => [...recent]

/** Errors that nothing caught (a script error, a promise nobody waited for). */
export function installErrorLog(): void {
  window.addEventListener('error', (e) => recordError(`Uncaught: ${e.message} (${e.filename?.split('/').pop()}:${e.lineno}:${e.colno})\n${e.error?.stack ?? ''}`))
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: string; stack?: string } | string | undefined
    recordError(`Unhandled rejection: ${typeof r === 'string' ? r : `${r?.message ?? JSON.stringify(r)}\n${r?.stack ?? ''}`}`)
  })
}
