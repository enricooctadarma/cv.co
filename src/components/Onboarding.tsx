import { updateProfile } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { useEffect, useState, type FormEvent } from 'react'
import { auth, db } from '../firebase'
import { useT } from '../i18n'
import Celebration from './Celebration'
import { toast } from './Feedback'

const field = 'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900'

// Muncul sekali untuk akun yang belum mengisi profil
export default function Onboarding({ onSaved }: { onSaved: () => void }) {
  const t = useT()
  const user = auth.currentUser!
  const [step, setStep] = useState<'off' | 'form' | 'claim' | 'done'>('off')
  const [name, setName] = useState(user.displayName ?? '')
  const [age, setAge] = useState('')
  const [role, setRole] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getDoc(doc(db, 'users', user.uid, 'profile', 'info'))
      .then((snap) => { if (!snap.exists()) setStep('form') })
      .catch(console.error)
  }, [user.uid])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateProfile(user, { displayName: name.trim() })
      await setDoc(doc(db, 'users', user.uid, 'profile', 'info'), { name: name.trim(), age: Number(age), role: role.trim() })
      onSaved()
      toast(t('Profil disimpan', 'Profile saved'))
      setStep('claim')
    } catch {
      toast(t('Gagal menyimpan profil', 'Could not save your profile'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const claim = async () => {
    setBusy(true)
    try {
      const res = await fetch('/api/wallet', { method: 'POST', headers: { Authorization: `Bearer ${await user.getIdToken()}` } })
      if (res.ok) setStep('done')
      else if (res.status === 409) { toast(t('Token starter sudah pernah diklaim', 'Starter tokens already claimed'), 'info'); setStep('off') }
      else throw new Error()
    } catch {
      toast(t('Gagal klaim. Coba lagi.', 'Claim failed. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (step === 'off') return null
  if (step === 'done') return <Celebration onClose={() => setStep('off')} />

  const button = 'w-full rounded-xl bg-teal-700 py-3 font-bold text-white disabled:opacity-40'
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-40 grid place-items-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white text-slate-800 shadow-2xl">
        <div className="bg-gradient-to-br from-teal-700 to-slate-900 p-6 text-white">
          <p className="text-4xl">{step === 'form' ? '👋' : '🎁'}</p>
          <h2 className="mt-2 text-2xl font-bold">{step === 'form' ? t('Selamat datang!', 'Welcome!') : t('Hadiah untukmu', 'A gift for you')}</h2>
          <p className="mt-1 text-sm text-teal-100">{step === 'form' ? t('Kenalan dulu, lalu ambil 100 token gratis.', 'Tell us about you, then get 100 free tokens.') : t('Profilmu sudah lengkap.', 'Your profile is ready.')}</p>
        </div>
        {step === 'form' ? (
          <form onSubmit={save} className="space-y-3 p-6 text-sm">
            <label className="block">{t('Nama panggilan', 'Your name')}<input required maxLength={40} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
            <label className="block">{t('Umur', 'Age')}<input required type="number" min={13} max={100} value={age} onChange={(e) => setAge(e.target.value)} className={field} /></label>
            <label className="block">{t('Kamu sebagai apa?', 'What do you do?')}
              <input required maxLength={60} list="roles" value={role} onChange={(e) => setRole(e.target.value)} className={field} />
              <datalist id="roles">{['Mahasiswa', 'Fresh graduate', 'Karyawan', 'Freelancer', 'Pencari kerja'].map((r) => <option key={r} value={r} />)}</datalist>
            </label>
            <button type="submit" disabled={busy} className={button}>{busy ? t('Menyimpan...', 'Saving...') : t('Lanjut', 'Next')}</button>
          </form>
        ) : (
          <div className="p-6">
            <button type="button" onClick={claim} disabled={busy} className={button}>{busy ? t('Mengklaim...', 'Claiming...') : t('Klaim 100 token gratis', 'Claim 100 free tokens')}</button>
          </div>
        )}
      </div>
    </div>
  )
}