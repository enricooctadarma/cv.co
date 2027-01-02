import { useSettings } from '../store/useSettings'
import { toast } from './Feedback'
import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { auth, db } from '../firebase'
import { useT } from '../i18n'
import { logout, useSync } from '../sync'
import { useAdmin } from '../store/useAdmin'
import { useDisplayName } from '../store/useProfile'
import { useNotif, useWatchNotifs } from '../store/useNotif'
import { Footer, LangSwitch, ThemeSwitch } from './Controls'
import Onboarding from './Onboarding'

const item = 'block w-full cursor-pointer rounded-xl px-3 py-2.5 text-left text-sm font-medium'
const tones = { saved: 'text-emerald-600', saving: 'text-amber-600', error: 'text-red-600' }

export default function Layout() {
  const { pathname } = useLocation()
  const status = useSync((s) => s.status)
  const t = useT()
  const user = auth.currentUser
  const name = useDisplayName()
  const admin = useAdmin()
  const { unread } = useNotif()
  useWatchNotifs()
  const editing = /^\/(cv|surat)\//.test(pathname)
  const settings = useSettings()
  const menu = useRef<HTMLDetailsElement>(null)
  const [balance, setBalance] = useState<number | null>(null)

  useEffect(() => onSnapshot(
    doc(db, 'wallets', auth.currentUser!.uid),
    (snap) => setBalance(snap.data()?.balance ?? 0),
    () => setBalance(null),
  ), [])

  useEffect(() => {
    const close = (e: Event) => {
      if (!menu.current?.open) return
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menu.current.contains(e.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  const saved = { saved: t('Tersimpan', 'Saved'), saving: t('Menyimpan...', 'Saving...'), error: t('Gagal menyimpan', 'Save failed') }[status]
  const avatar = <img src={user?.photoURL ?? '/favicon.svg'} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover" />

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-800">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className={`mx-auto flex ${editing ? 'max-w-7xl' : 'max-w-[66rem]'} items-center justify-between gap-2 px-4 py-2.5`}>
          <Link to="/dashboard" className="text-lg font-bold text-slate-900">CV.Enrico</Link>
          <div className="flex items-center justify-end gap-3">
            {balance !== null && <Link to="/token" className="whitespace-nowrap rounded-full border border-teal-600 px-3 py-1 text-xs font-bold">{balance} token</Link>}
            <LangSwitch />
            <ThemeSwitch />
            <details ref={menu} key={pathname} className="relative">
              <summary aria-label={t('Menu akun', 'Account menu')} className="relative flex cursor-pointer list-none">
                {avatar}
                {unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-red-500" />}
              </summary>
              <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <p className="truncate px-3 pt-2 text-sm font-bold">{name}</p>
                <p className="mb-2 truncate border-b border-slate-100 px-3 pb-2 text-xs text-slate-500">{user?.email}</p>
                <Link to="/dashboard" className={`${item} hover:bg-slate-100`}>{t('Beranda', 'Dashboard')}</Link>
                {admin === false && (
                  <Link to="/notifikasi" className={`${item} flex items-center justify-between hover:bg-slate-100`}>
                    {t('Notifikasi', 'Notifications')}
                    {unread > 0 && <span className="rounded-full bg-red-500 px-2 text-xs font-bold text-white">{unread}</span>}
                  </Link>
                )}
                <Link to="/token" className={`${item} hover:bg-slate-100`}>{t('Token', 'Tokens')}</Link>
                <Link to="/lapor" className={`${item} hover:bg-slate-100`}>{t('Laporkan masalah', 'Report a problem')}</Link>
                <Link to="/akun" className={`${item} hover:bg-slate-100`}>{t('Pengaturan akun', 'Account settings')}</Link>
                {admin && <Link to="/admin" className={`${item} text-teal-700 hover:bg-slate-100`}>{t('Panel admin', 'Admin panel')}</Link>}
                <button type="button" onClick={() => logout().then(() => { if (!auth.currentUser) toast(t('Berhasil keluar', 'Signed out')) }).catch(() => toast(t('Gagal keluar', 'Sign out failed'), 'error'))} className={`${item} text-red-600 hover:bg-red-50`}>{t('Keluar', 'Sign out')}</button>
              </div>
            </details>
          </div>
        </div>
        {editing && <p role="status" className={`mx-auto max-w-7xl px-4 pb-1.5 text-right text-xs ${tones[status]}`}>{saved}</p>}
      </header>
      {settings.announcement && <p role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-800">{settings.announcement}</p>}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">{settings.maintenance
          ? <p role="status" className="py-20 text-center font-bold">{t('Web sedang dalam perbaikan. Coba lagi nanti.', 'Under maintenance. Please try again later.')}</p>
          : <Outlet />}</main>
      <Footer />
      <Onboarding />
    </div>
  )
}