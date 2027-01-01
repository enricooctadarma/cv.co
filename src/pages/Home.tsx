import { Link } from 'react-router'
import { auth } from '../firebase'
import { useT } from '../i18n'

export function Welcome() {
  const t = useT()
  const features = [
    [t('CV siap pakai', 'Ready CV templates'), t('Tiga template dengan foto, font, dan warna.', 'Three templates with photo, fonts, and colors.')],
    [t('Surat otomatis', 'Auto cover letter'), t('Draf dari data CV, tinggal disesuaikan.', 'A draft from your CV, ready to adjust.')],
    [t('Tersimpan di akun', 'Saved to your account'), t('Lanjutkan dari perangkat mana pun.', 'Continue from any device.')],
  ]
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between p-5">
        <span className="text-xl font-bold text-teal-700">CV.co</span>
        <Link to="/dashboard" className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium">{t('Masuk', 'Sign in')}</Link>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16">
        <div className="grid items-center gap-10 py-10 lg:grid-cols-2">
          <div className="space-y-6">
            <h1 className="text-4xl font-bold leading-tight sm:text-6xl">{t('CV rapi, lamaran lebih percaya diri', 'A clean CV, a confident application')}</h1>
            <p className="max-w-md text-lg text-slate-600">{t('Isi datamu sekali, lalu pakai untuk CV dan surat lamaran.', 'Enter your data once, use it for your CV and cover letter.')}</p>
            <Link to="/dashboard" className="inline-block rounded-full bg-teal-700 px-8 py-3 font-bold text-white shadow-lg shadow-teal-700/25">{t('Mulai sekarang', 'Get started')}</Link>
          </div>
          <div aria-hidden className="mx-auto w-72 rotate-2 space-y-4 rounded-xl bg-white p-7 shadow-2xl">
            <div className="mx-auto h-4 w-40 rounded bg-slate-800" />
            <div className="mx-auto h-2 w-52 rounded bg-slate-200" />
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-2">
                <div className="h-3 w-24 rounded bg-teal-700" />
                <div className="h-px bg-slate-300" />
                <div className="h-2 rounded bg-slate-200" />
                <div className="h-2 w-5/6 rounded bg-slate-200" />
                <div className="h-2 w-2/3 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {features.map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-bold">{title}</h2>
              <p className="mt-2 text-sm text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

export function Dashboard() {
  const t = useT()
  const cards = [
    ['/cv', t('Buat CV', 'Build a CV'), t('Isi data dan lihat hasilnya langsung.', 'Fill in your data and preview it live.')],
    ['/surat', t('Surat lamaran', 'Cover letter'), t('Draf otomatis dengan tanda tangan.', 'Auto draft with your signature.')],
    ['/akun', t('Akun', 'Account'), t('Profil, cadangan data, dan keluar.', 'Profile, backup, and sign out.')],
  ]
  return (
    <div className="mx-auto max-w-4xl space-y-6 py-6">
      <div className="rounded-3xl bg-gradient-to-r from-teal-800 to-slate-900 p-8 text-white">
        <h1 className="text-3xl font-bold">{t('Halo', 'Hello')}, {auth.currentUser?.displayName?.split(' ')[0]}</h1>
        <p className="mt-2 text-teal-100">{t('Mau mengerjakan apa hari ini?', 'What are you working on today?')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(([to, title, text]) => (
          <Link key={to} to={to} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-teal-600 hover:shadow-md">
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}