import type { ChangeEvent } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useT } from '../i18n'
import { usePrefs } from '../store/usePrefs'

const keys = ['cv_co', 'cv_co_letter', 'cv_co_prefs']
const button = 'cursor-pointer rounded-lg border border-white/30 px-3 py-1.5 text-sm hover:bg-white/10'

function backup() {
  const content = Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)]))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(content)], { type: 'application/json' }))
  link.download = 'backup-cv.json'
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function Layout() {
  const { lang, set } = usePrefs()
  const t = useT()
  const links = [
    { to: '/', label: t('Buat CV', 'Build CV') },
    { to: '/surat', label: t('Surat lamaran', 'Cover letter') },
  ]

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const content = JSON.parse(await file.text())
      if (!JSON.parse(content.cv_co).state.data) throw new Error('format')
      if (!window.confirm(t('Ganti data sekarang?', 'Replace current data?'))) return
      keys.forEach((key) => content[key] && localStorage.setItem(key, content[key]))
      window.location.reload()
    } catch {
      window.alert(t('File backup tidak valid.', 'Invalid backup file.'))
    } finally {
      input.value = ''
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="sticky top-0 z-10 bg-teal-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="text-xl font-bold">CV.co</span>
          <nav className="flex gap-1">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to}
                className={({ isActive }) => `rounded-lg px-4 py-1.5 text-sm ${isActive ? 'bg-white font-bold text-teal-900' : 'hover:bg-white/10'}`}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {(['id', 'en'] as const).map((code) => (
              <button key={code} type="button" onClick={() => set({ lang: code })}
                className={`${button} ${lang === code ? 'bg-amber-300 font-bold text-teal-950' : ''}`}>
                {code.toUpperCase()}
              </button>
            ))}
            <button type="button" onClick={backup} className={button}>Backup</button>
            <label className={button}>
              {t('Pulihkan', 'Restore')}
              <input type="file" accept=".json" onChange={restore} className="hidden" />
            </label>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}