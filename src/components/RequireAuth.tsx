import { onAuthStateChanged, type User } from 'firebase/auth'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { auth, login } from '../firebase'
import { useT } from '../i18n'
import { startSync, stopSync } from '../sync'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const t = useT()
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

  if (user === null) {
    return (
      <div className="grid min-h-screen bg-white lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-teal-900 to-slate-900 p-12 text-white lg:flex">
          <Link to="/" className="text-xl font-bold">CV.co</Link>
          <div>
            <h2 className="text-4xl font-bold leading-tight">{t('Satu akun untuk semua lamaranmu', 'One account for all your applications')}</h2>
            <p className="mt-4 max-w-sm text-teal-100">{t('CV dan surat lamaran tersimpan di akunmu, bisa dibuka dari laptop atau HP.', 'Your CV and letter are saved to your account, on laptop or phone.')}</p>
          </div>
          <p className="text-sm text-teal-200">CV.co</p>
        </div>
        <div className="grid place-items-center p-6">
          <div className="w-full max-w-sm space-y-5 text-center">
            <h1 className="text-3xl font-bold text-slate-900">{t('Selamat datang', 'Welcome')}</h1>
            <p className="text-sm text-slate-500">{t('Masuk untuk mulai atau melanjutkan.', 'Sign in to start or continue.')}</p>
            <button type="button" onClick={() => login().catch((e) => setError(e.code))} className="w-full rounded-xl border border-slate-300 py-3 font-medium shadow-sm hover:bg-slate-50">
              {t('Masuk dengan Google', 'Continue with Google')}
            </button>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Link to="/" className="inline-block text-sm text-slate-500 underline">{t('Kembali ke beranda', 'Back to home')}</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center p-6 text-center text-sm text-slate-500">
      {error ? (
        <div className="space-y-3">
          <p>{t('Gagal memuat data', 'Failed to load data')}: {error}</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)} className="rounded-lg bg-teal-700 px-5 py-2 text-white">{t('Coba lagi', 'Retry')}</button>
        </div>
      ) : <p>{t('Memuat...', 'Loading...')}</p>}
    </div>
  )
}