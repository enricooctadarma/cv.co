import { onAuthStateChanged, type User } from 'firebase/auth'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { auth, login } from '../firebase'
import { useT } from '../i18n'
import { startSync, stopSync } from '../sync'
import { Footer, LangSwitch, ThemeSwitch } from './Controls'
import { toast } from './Feedback'
import { PageLoader } from './PageLoader'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const t = useT()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => onAuthStateChanged(auth, async (next) => {
    setUser(next)
    setReady(false)
    setError('')
    if (!next) return stopSync()
    try {
      setReady(await startSync(next.uid))
    } catch (e) {
      setError((e as { code?: string }).code ?? 'error')
    }
  }), [attempt])

  if (user && ready) return children

  const messages: Record<string, string> = {
    'auth/popup-closed-by-user': t('Jendela login ditutup sebelum selesai.', 'The sign-in window was closed before finishing.'),
    'auth/cancelled-popup-request': t('Login dibatalkan. Coba lagi.', 'Sign-in was cancelled. Try again.'),
    'auth/popup-blocked': t('Popup diblokir browser. Izinkan popup lalu coba lagi.', 'Your browser blocked the popup. Allow popups and try again.'),
    'auth/network-request-failed': t('Koneksi bermasalah. Cek internet kamu.', 'Connection problem. Check your internet.'),
    'auth/unauthorized-domain': t('Domain web ini belum diizinkan untuk login.', 'This domain is not authorized for sign-in.'),
    'permission-denied': t('Akunmu tidak punya akses ke data ini.', 'Your account has no access to this data.'),
    unavailable: t('Server tidak bisa dihubungi. Cek internet kamu.', 'Cannot reach the server. Check your internet.'),
  }
  const message = messages[error] ?? t('Terjadi kesalahan. Coba lagi.', 'Something went wrong. Try again.')

  if (user === null) {
    return (
      <div className="grid min-h-screen bg-white lg:grid-cols-2">
        <div className="hidden flex-col justify-center bg-gradient-to-br from-teal-900 to-slate-900 p-12 text-white lg:flex">
          <div>
            <h2 className="text-4xl font-bold leading-tight">{t('Satu akun untuk semua lamaranmu', 'One account for all your applications')}</h2>
            <p className="mt-4 max-w-sm text-teal-100">{t('CV dan surat lamaran tersimpan di akunmu, bisa dibuka dari laptop atau HP.', 'Your CV and letter are saved to your account, on laptop or phone.')}</p>
          </div>
        </div>
        <div className="relative grid place-items-center p-6">
          <div className="absolute right-4 top-4 flex gap-2"><LangSwitch /><ThemeSwitch /></div>
          <div className="fade-up w-full max-w-sm space-y-5 text-center">
            <h1 className="text-3xl font-bold text-slate-900">{t('Selamat datang', 'Welcome')}</h1>
            <p className="text-sm text-slate-500">{t('Masuk untuk mulai atau melanjutkan.', 'Sign in to start or continue.')}</p>
            <button type="button" onClick={() => login()
              .then(() => { if (pathname !== '/admin') navigate('/dashboard', { replace: true }); toast(t('Berhasil masuk', 'Signed in')) })
              .catch((e) => { setError(e.code); toast(t('Gagal masuk', 'Sign in failed'), 'error') })} className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 py-3 font-medium shadow-sm hover:bg-slate-50">
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="h-5 w-5" />
              {t('Masuk dengan Google', 'Continue with Google')}
            </button>
            {error && <p className="text-sm text-red-600">{message}</p>}
            <Link to="/" className="inline-block text-sm text-slate-500 underline">{t('Kembali ke beranda', 'Back to home')}</Link>
          </div>
          <div className="absolute inset-x-0 bottom-0"><Footer /></div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center p-6 text-center text-sm text-slate-500">
      {error ? (
        <div className="space-y-3">
          <p>{t('Gagal memuat data', 'Failed to load data')}. {message}</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)} className="rounded-lg bg-teal-700 px-5 py-2 text-white">{t('Coba lagi', 'Retry')}</button>
        </div>
      ) : <PageLoader />}
    </div>
  )
}