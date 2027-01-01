import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { usePrefs } from '../store/usePrefs'
import { logout, useSync } from '../sync'

const item = 'block w-full cursor-pointer rounded-xl px-3 py-2.5 text-left text-sm font-medium'
const tones = { saved: 'text-emerald-600', saving: 'text-amber-600', error: 'text-red-600' }

export default function Layout() {
  const { lang, set } = usePrefs()
  const { pathname } = useLocation()
  const status = useSync((s) => s.status)
  const t = useT()
  const user = auth.currentUser
  const saved = { saved: t('Tersimpan', 'Saved'), saving: t('Menyimpan...', 'Saving...'), error: t('Gagal menyimpan', 'Save failed') }[status]
  const avatar = <img src={user?.photoURL ?? '/favicon.svg'} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover" />

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-2 items-center gap-2 px-4 py-2.5 md:grid-cols-3">
          <Link to="/dashboard" className="text-lg font-bold text-slate-900">CV.Co</Link>
          <nav className="order-3 col-span-2 grid grid-cols-2 rounded-full bg-slate-100 p-1 md:order-none md:col-span-1">
            {[['/cv', 'CV'], ['/surat', t('Surat lamaran', 'Cover letter')]].map(([to, text]) => (
              <NavLink key={to} to={to}
                className={({ isActive }) => `rounded-full py-1.5 text-center text-sm font-medium ${isActive ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-500'}`}>
                {text}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-3">
            <span role="status" className={`text-xs ${tones[status]} ${status === 'error' ? '' : 'hidden lg:block'}`}>{saved}</span>
            <div className="flex rounded-full bg-slate-100 p-1">
              {(['id', 'en'] as const).map((code) => (
                <button key={code} type="button" onClick={() => set({ lang: code })} aria-pressed={lang === code}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${lang === code ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-400'}`}>
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <details key={pathname} className="relative">
              <summary aria-label={t('Menu akun', 'Account menu')} className="flex cursor-pointer list-none">{avatar}</summary>
              <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <p className="truncate px-3 pt-2 text-sm font-bold">{user?.displayName}</p>
                <p className="mb-2 truncate border-b border-slate-100 px-3 pb-2 text-xs text-slate-500">{user?.email}</p>
                <Link to="/akun" className={`${item} hover:bg-slate-100`}>{t('Pengaturan akun', 'Account settings')}</Link>
                <button type="button" onClick={logout} className={`${item} text-red-600 hover:bg-red-50`}>{t('Keluar', 'Sign out')}</button>
              </div>
            </details>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5"><Outlet /></main>
    </div>
  )
}