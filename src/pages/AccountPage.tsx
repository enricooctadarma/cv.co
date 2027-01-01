import type { ChangeEvent } from 'react'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { emptyData, useCvStore } from '../store/useCvStore'
import { emptyLetter, useLetterStore } from '../store/useLetterStore'
import { logout } from '../sync'

const keys = ['cv_co', 'cv_co_letter', 'cv_co_prefs']
const button = 'cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm'
const card = 'rounded-2xl border border-slate-200 bg-white p-6'

function backup() {
  const content = Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)]))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(content)]))
  link.download = 'backup-cv.json'
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function AccountPage() {
  const t = useT()
  const user = auth.currentUser

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const content = JSON.parse(await file.text())
      if (!JSON.parse(content.cv_co).state.data) throw new Error()
      if (!window.confirm(t('Ganti data sekarang?', 'Replace current data?'))) return
      keys.forEach((k) => content[k] && localStorage.setItem(k, content[k]))
      localStorage.setItem('cv_co_dirty', '1')
      window.location.reload()
    } catch {
      window.alert(t('File tidak valid.', 'Invalid file.'))
    }
  }

  const clear = () => {
    if (!window.confirm(t('Hapus CV dan surat di akun ini?', 'Delete the CV and letter in this account?'))) return
    useCvStore.setState({ data: emptyData })
    useLetterStore.setState({ info: emptyLetter })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className={`${card} flex flex-wrap items-center gap-4`}>
        <img src={user?.photoURL ?? '/favicon.svg'} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full" />
        <div className="min-w-0">
          <h1 className="text-xl font-bold">{user?.displayName}</h1>
          <p className="truncate text-sm text-slate-500">{user?.email}</p>
        </div>
        <button type="button" onClick={logout} className={`${button} ml-auto`}>{t('Keluar', 'Sign out')}</button>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t('Cadangan data', 'Data backup')}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={backup} className={button}>{t('Unduh cadangan', 'Download backup')}</button>
          <label className={button}>
            {t('Pulihkan', 'Restore')}
            <input type="file" accept=".json" onChange={restore} className="hidden" />
          </label>
        </div>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold text-red-600">{t('Hapus data', 'Delete data')}</h2>
        <button type="button" onClick={clear} className={`${button} text-red-600`}>{t('Hapus CV dan surat', 'Delete CV and letter')}</button>
      </section>
    </div>
  )
}