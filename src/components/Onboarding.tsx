import { useSettings } from '../store/useSettings'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { roles } from '../roles'
import { usePrefs, type Lang } from '../store/usePrefs'
import { claimStarter, loadProfile, saveProfile, starterAvailable, useProfile } from '../store/useProfile'
import Celebration from './Celebration'
import { toast } from './Feedback'
import Select from './Select'

const field = 'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900'
const button = 'w-full rounded-lg bg-teal-700 py-3 text-sm font-bold text-white disabled:opacity-40'
const skipKey = 'cv_co_claim_later'
// Akun yang profil dan klaimnya sudah beres di browser ini, jadi tidak perlu ditutup blur lagi
const readyKey = 'cv_co_ready'
// Di bawah navbar (z-20), jadi navbar tetap kelihatan dan halaman di belakangnya tidak
const overlay = 'fixed inset-0 z-10 grid place-items-center bg-slate-900/30 p-3 pt-16 backdrop-blur-3xl'

// Isi profil satu halaman per pertanyaan, lalu klaim token kalau masih berhak
export default function Onboarding() {
  const t = useT()
  const { starter, cost } = useSettings()
  const navigate = useNavigate()
  const { lang, set } = usePrefs()
  const user = auth.currentUser!
  const [step, setStep] = useState<'checking' | 'off' | 'form' | 'claim' | 'done'>(() =>
    localStorage.getItem(readyKey) === user.uid || sessionStorage.getItem(skipKey) === user.uid ? 'off' : 'checking')
  const check = useRef<Promise<boolean>>(Promise.resolve(false))
  const [eligible, setEligible] = useState(true)
  const [page, setPage] = useState(0)
  const [name, setName] = useState(user.displayName?.split(' ')[0] ?? '')
  const [age, setAge] = useState('')
  const [role, setRole] = useState('')
  const [other, setOther] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    // Profil dan hak klaim dicek bersamaan. Form user baru tidak menunggu server wallet.
    const eligibility = starterAvailable().catch((e) => { console.error(e); return false })
    check.current = eligibility
    eligibility.then((ok) => { if (!cancelled) setEligible(ok) })
    loadProfile(user.uid)
      .then(async () => {
        if (cancelled) return
        if (!useProfile.getState().profile) return setStep('form')
        if (sessionStorage.getItem(skipKey) === user.uid) return setStep('off')
        const ok = await eligibility
        if (cancelled) return
        if (!ok) localStorage.setItem(readyKey, user.uid)
        setStep(ok ? 'claim' : 'off')
      })
      .catch((e) => {
        console.error(e)
        if (cancelled) return
        setStep('off')
        toast(t('Gagal memuat profil', 'Could not load your profile'), 'error')
      })
    return () => { cancelled = true }
  }, [user.uid])

  const open = step === 'checking' || step === 'form' || step === 'claim'
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = '' }
  }, [open])

  const finalRole = role === 'other' ? other.trim() : role
  const valid = [!!name.trim(), Number.isInteger(Number(age)) && Number(age) >= 13 && Number(age) <= 100, !!finalRole]

  const next = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid[page] || busy) return
    if (page < 2) return setPage(page + 1)
    setBusy(true)
    try {
      await saveProfile({ name: name.trim(), age: Number(age), role: finalRole })
      if (await check.current) setStep('claim')
      else {
        localStorage.setItem(readyKey, user.uid)
        setStep('off')
        toast(t('Profil disimpan', 'Profile saved'))
      }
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
      toast(t('Token starter untuk email ini sudah pernah diklaim', 'This email already claimed the starter tokens'), 'info')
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
  if (step === 'checking') {
    return (
      <div className={overlay} role="status" aria-label={t('Memuat', 'Loading')}>
        <span className="h-9 w-9 animate-spin rounded-full border-4 border-slate-300 border-t-teal-700" />
      </div>
    )
  }
  if (step === 'done') return <Celebration onClose={() => { setStep('off'); navigate('/dashboard') }} />

  const titles = [
    [t('Siapa nama panggilanmu?', 'What should we call you?'), t('Dipakai di profil dan sapaan.', 'Used on your profile and greeting.')],
    [t('Berapa umurmu?', 'How old are you?'), t('Umur 13 sampai 100 tahun.', 'Ages 13 to 100.')],
    [t('Kamu sebagai apa?', 'What do you do?'), t('Pilih yang paling cocok.', 'Pick the closest one.')],
    [t('Ambil token gratismu', 'Get your free tokens'), t(`Cukup untuk ${Math.floor(starter / cost)} unduhan PDF.`, `Enough for ${Math.floor(starter / cost)} PDF downloads.`)],
  ]
  const total = eligible ? 4 : 3
  const current = step === 'claim' ? 3 : page
  const options: [string, string][] = [...Object.entries(roles).map(([key, pair]): [string, string] => [key, t(...pair)]), ['other', t('Lainnya', 'Other')]]

  return (
    <div className={overlay}>
      <style>{`@keyframes rise{from{transform:translateY(24px);opacity:0}}`}</style>
      <div role="dialog" aria-modal="true" aria-label={titles[current][0]}
        className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-6 text-slate-800 shadow-2xl"
        style={{ animation: 'rise .3s ease-out' }}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">CV.Enrico</span>
          <Select small aria-label={t('Bahasa', 'Language')} value={lang} onChange={(e) => set({ lang: e.target.value as Lang })}>
            <option value="id">ID</option>
            <option value="en">EN</option>
          </Select>
        </div>

        <h2 className="mt-5 text-xl font-bold">{titles[current][0]}</h2>
        <p className="mb-5 mt-1 text-sm text-slate-500">{titles[current][1]}</p>

        {step === 'form' ? (
          <form onSubmit={next}>
            {page === 0 && <input key="name" required autoFocus maxLength={30} aria-label={titles[0][0]} placeholder={t('Nama panggilan', 'Nickname')} value={name} onChange={(e) => setName(e.target.value)} className={field} />}
            {page === 1 && <input key="age" required autoFocus type="number" inputMode="numeric" min={13} max={100} aria-label={t('Umur', 'Age')} placeholder={t('Umur', 'Age')} value={age} onChange={(e) => setAge(e.target.value)} className={field} />}
            {page === 2 && (
              <div className="space-y-2">
                <div role="group" aria-label={titles[2][0]} className="grid grid-cols-2 gap-2">
                  {options.map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={role === key} onClick={() => setRole(key)}
                      className={`rounded-lg border px-3 py-2.5 text-sm ${role === key ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200'}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {role === 'other' && <input autoFocus maxLength={40} aria-label={t('Tulis peranmu', 'Your role')} placeholder={t('Tulis peranmu', 'Type your role')} value={other} onChange={(e) => setOther(e.target.value)} className={field} />}
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {page > 0 && <button type="button" onClick={() => setPage(page - 1)} disabled={busy} className="rounded-lg border border-slate-200 px-4 text-sm">{t('Kembali', 'Back')}</button>}
              <button type="submit" disabled={busy || !valid[page]} className={button}>
                {busy ? t('Menyimpan...', 'Saving...') : page < 2 ? t('Lanjut', 'Next') : t('Simpan', 'Save')}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center">
            <p className="text-5xl font-bold">{starter}</p>
            <p className="mb-5 text-sm text-slate-500">token</p>
            <button type="button" onClick={claim} disabled={busy} className={button}>
              {busy ? t('Sebentar...', 'One moment...') : t('Klaim sekarang', 'Claim now')}
            </button>
            <button type="button" onClick={later} disabled={busy} className="mt-3 text-xs text-slate-500 underline">{t('Nanti saja', 'Maybe later')}</button>
          </div>
        )}

        <div className="mt-6 flex gap-1.5" role="img" aria-label={t(`Langkah ${current + 1} dari ${total}`, `Step ${current + 1} of ${total}`)}>
          {titles.slice(0, total).map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= current ? 'bg-teal-700' : 'bg-slate-200'}`} />)}
        </div>
      </div>
    </div>
  )
}