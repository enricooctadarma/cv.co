import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState, type FormEvent } from 'react'
import { auth, db } from '../firebase'
import { useT } from '../i18n'
import { claimStarter, loadProfile, saveProfile, useProfile } from '../store/useProfile'
import Celebration from './Celebration'
import { toast } from './Feedback'

const field = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900'
const button = 'w-full rounded-xl bg-teal-700 py-3.5 font-bold text-white disabled:opacity-40'
const skipKey = 'cv_co_claim_later'

// Langkah 1: isi profil (akun baru). Langkah 2: klaim token. Lalu perayaan.
export default function Onboarding() {
  const t = useT()
  const user = auth.currentUser!
  const loaded = useProfile((s) => s.loaded)
  const [step, setStep] = useState<'off' | 'form' | 'claim' | 'done'>('off')
  const [name, setName] = useState(user.displayName?.split(' ')[0] ?? '')
  const [age, setAge] = useState('')
  const [role, setRole] = useState('')
  const [other, setOther] = useState('')
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(0)

  const roles = [t('Mahasiswa', 'Student'), 'Fresh graduate', t('Karyawan', 'Employee'), 'Freelancer', t('Pencari kerja', 'Job seeker'), t('Lainnya', 'Other')]
  const isOther = role === roles[5]
  const finalRole = (isOther ? other : role).trim()

  useEffect(() => {
    loadProfile(user.uid).catch((e) => {
      console.error(e)
      toast(t('Gagal memuat profil', 'Could not load your profile'), 'error')
    })
  }, [user.uid])

  useEffect(() => {
    const state = useProfile.getState()
    if (!state.loaded || state.uid !== user.uid) return
    if (!state.profile) return setStep('form')
    if (sessionStorage.getItem(skipKey) === user.uid) return
    // Profil sudah ada tapi token belum diklaim (misalnya halaman ditutup di langkah 2)
    getDoc(doc(db, 'wallets', user.uid))
      .then((snap) => { if (!snap.data()?.starterClaimed) setStep((s) => (s === 'off' ? 'claim' : s)) })
      .catch(console.error)
  }, [loaded])

  const open = step === 'form' || step === 'claim'
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = '' }
  }, [open])

  const valid = [!!name.trim(), Number.isInteger(Number(age)) && Number(age) >= 13 && Number(age) <= 100, !!finalRole]

  // Enter atau tombol Lanjut: pindah halaman, simpan di halaman terakhir
  const next = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid[page] || busy) return
    if (page < 2) return setPage(page + 1)
    setBusy(true)
    try {
      await saveProfile({ name: name.trim(), age: Number(age), role: finalRole })
      // Akun yang sudah pernah klaim tidak perlu ditawari lagi
      const snap = await getDoc(doc(db, 'wallets', user.uid)).catch(() => null)
      if (snap?.data()?.starterClaimed) {
        toast(t('Profil disimpan', 'Profile saved'))
        setStep('off')
      } else setStep('claim')
    } catch (e) {
      console.error(e)
      toast(t('Gagal menyimpan profil', 'Could not save your profile'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const claim = async () => {
    setBusy(true)
    try {
      if ((await claimStarter()) === 'ok') return setStep('done')
      sessionStorage.setItem(skipKey, user.uid)
      toast(t('Token starter sudah pernah diklaim', 'Starter tokens already claimed'), 'info')
      setStep('off')
    } catch {
      toast(t('Gagal klaim. Coba lagi.', 'Claim failed. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const later = () => {
    sessionStorage.setItem(skipKey, user.uid)
    setStep('off')
  }

  if (step === 'off') return null
  if (step === 'done') return <Celebration onClose={() => setStep('off')} />

  const current = step === 'claim' ? 3 : page
  const titles = [
    [t('Siapa nama panggilanmu?', 'What should we call you?'), t('Dipakai di profil dan sapaan.', 'Used on your profile and greeting.')],
    [t(`Berapa umurmu, ${name.trim()}?`, `How old are you, ${name.trim()}?`), t('Umur minimal 13 tahun.', 'You need to be at least 13.')],
    [t('Kamu sebagai apa?', 'What do you do?'), t('Pilih yang paling cocok.', 'Pick the closest one.')],
    [t(`Siap, ${name.trim()}!`, `All set, ${name.trim()}!`), t('Hadiahmu sudah bisa diambil.', 'Your gift is ready.')],
  ]

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/75 p-3 backdrop-blur-md">
      <style>{`@keyframes rise{from{transform:translateY(40px) scale(.95);opacity:0}}
        @keyframes slide{from{transform:translateX(28px);opacity:0}}
        @keyframes flip{to{transform:rotateY(360deg)}}`}</style>
      <div role="dialog" aria-modal="true" aria-label={titles[current][0]}
        className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white text-slate-800 shadow-2xl"
        style={{ animation: 'rise .45s cubic-bezier(.2,1.2,.4,1)' }}>
        <div className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-800 to-slate-900 px-6 pb-6 pt-5 text-white">
          <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-amber-300/25 blur-2xl" />
          <div className="relative flex gap-1.5" role="img" aria-label={t(`Langkah ${current + 1} dari 4`, `Step ${current + 1} of 4`)}>
            {titles.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= current ? 'bg-amber-300' : 'bg-white/25'}`} />)}
          </div>
          <h2 className="relative mt-5 break-words text-2xl font-bold">{titles[current][0]}</h2>
          <p className="relative mt-1 text-sm text-teal-100">{titles[current][1]}</p>
          {step === 'form' && (
            // Kartu profil yang terisi bertahap
            <div className="relative mt-4 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-3.5">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-300 text-xl font-bold text-teal-900">
                {name.trim().charAt(0).toUpperCase() || '?'}
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold">{t('Halo', 'Hello')}, {name.trim() || t('namamu', 'your name')}</p>
                <p className="truncate text-xs text-teal-100">{finalRole || t('Peranmu', 'Your role')}, {age || '??'} {t('tahun', 'years old')}</p>
              </div>
            </div>
          )}
        </div>

        {step === 'form' ? (
          <form onSubmit={next} className="p-6 text-sm">
            <div key={page} className="min-h-36" style={{ animation: 'slide .3s ease-out' }}>
              {page === 0 && <input required autoFocus maxLength={30} aria-label={titles[0][0]} placeholder={t('Nama panggilan', 'Nickname')} value={name} onChange={(e) => setName(e.target.value)} className={field} />}
              {page === 1 && <input required autoFocus type="number" inputMode="numeric" min={13} max={100} aria-label={t('Umur', 'Age')} placeholder={t('Umur', 'Age')} value={age} onChange={(e) => setAge(e.target.value)} className={field} />}
              {page === 2 && (
                <>
                  <div role="group" aria-label={titles[2][0]} className="grid grid-cols-2 gap-2">
                    {roles.map((label) => (
                      <button key={label} type="button" aria-pressed={role === label} onClick={() => setRole(label)}
                        className={`rounded-xl border px-3 py-3 font-medium ${role === label ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {isOther && <input autoFocus maxLength={40} aria-label={t('Tulis peranmu', 'Your role')} placeholder={t('Tulis peranmu', 'Type your role')} value={other} onChange={(e) => setOther(e.target.value)} className={field} />}
                </>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              {page > 0 && <button type="button" onClick={() => setPage(page - 1)} disabled={busy} className="rounded-xl border border-slate-200 px-5 font-medium">{t('Kembali', 'Back')}</button>}
              <button type="submit" disabled={busy || !valid[page]} className={button}>
                {busy ? t('Menyimpan...', 'Saving...') : page < 2 ? t('Lanjut', 'Next') : t('Simpan profil', 'Save profile')}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 p-6 text-center">
            <div aria-hidden className="mx-auto grid h-28 w-28 place-items-center rounded-full border-8 border-amber-300 bg-amber-400 text-3xl font-bold text-teal-900 shadow-lg" style={{ animation: 'flip 2.6s ease-in-out infinite' }}>100</div>
            <p className="text-2xl font-bold text-teal-700">{t('100 token gratis', '100 free tokens')}</p>
            <p className="text-sm text-slate-500">{t('Cukup untuk 10 unduhan PDF.', 'Enough for 10 PDF downloads.')}</p>
            <button type="button" onClick={claim} disabled={busy} className={button}>
              {busy ? t('Sebentar...', 'One moment...') : t('Klaim sekarang', 'Claim now')}
            </button>
            <button type="button" onClick={later} disabled={busy} className="text-xs text-slate-500 underline">{t('Nanti saja', 'Maybe later')}</button>
          </div>
        )}
      </div>
    </div>
  )
}