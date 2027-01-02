import { emptyData } from '../store/useCvStore'
import Select from '../components/Select'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { LangSwitch, ThemeSwitch } from '../components/Controls'
import { confirmDelete, confirmDialog, Modal, toast } from '../components/Feedback'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { roleKey, roleLabel, roles } from '../roles'
import { fromLegacy, maxDocs, useDocs } from '../store/useDocs'
import { papers, usePrefs, type Lang, type Paper } from '../store/usePrefs'
import { saveProfile, useDisplayName, useProfile } from '../store/useProfile'
import { deleteAccount, logout } from '../sync'

const button = 'cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm'
const select = 'border border-slate-200 bg-white px-3 py-2 text-sm'
const card = 'lift rounded-2xl border border-slate-200 bg-white p-6'

function backup() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ docs: useDocs.getState().docs, prefs: usePrefs.getState() })]))
  link.download = 'backup-cv.json'
  link.click()
  URL.revokeObjectURL(link.href)
}

// Tolak file yang isinya rusak supaya tidak menimpa dokumen yang ada
function isDoc(d: unknown) {
  const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  if (!isObject(d) || typeof d.id !== 'string' || typeof d.name !== 'string' || typeof d.updatedAt !== 'number') return false
  if (d.kind === 'letter') return isObject(d.info) && Object.values(d.info).every((v) => typeof v === 'string')
  const data = d.data
  return d.kind === 'cv' && isObject(data) && Object.entries(emptyData).every(([key, fallback]) =>
    data[key] === undefined || (Array.isArray(fallback) ? Array.isArray(data[key]) && (data[key] as unknown[]).every((v) => v !== null) : typeof data[key] === typeof fallback))
}

function read(text: string) {
  const content = JSON.parse(text)
  if (Array.isArray(content.docs)) return { docs: content.docs, prefs: content.prefs }
  const cv = JSON.parse(content.cv_co).state
  const prefs = content.cv_co_prefs ? JSON.parse(content.cv_co_prefs).state : undefined
  const letter = content.cv_co_letter ? JSON.parse(content.cv_co_letter).state.info : undefined
  return { docs: fromLegacy({ cv: cv.data, cvs: cv, letter, prefs }), prefs }
}

const input = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900'

function EditProfile({ onClose }: { onClose: () => void }) {
  const t = useT()
  const profile = useProfile((s) => s.profile)
  const saved = roleKey(profile?.role)
  const custom = !!saved && !(saved in roles)
  const [name, setName] = useState(profile?.name ?? auth.currentUser?.displayName?.split(' ')[0] ?? '')
  const [age, setAge] = useState(String(profile?.age ?? ''))
  const [role, setRole] = useState(custom ? 'other' : saved || 'student')
  const [other, setOther] = useState(custom ? saved : '')
  const [busy, setBusy] = useState(false)
  const finalRole = role === 'other' ? other.trim() : role

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !finalRole) return toast(t('Lengkapi nama dan peranmu', 'Fill in your name and role'), 'info')
    setBusy(true)
    try {
      await saveProfile({ name: name.trim(), age: Number(age), role: finalRole })
      toast(t('Profil diperbarui', 'Profile updated'))
      onClose()
    } catch {
      toast(t('Gagal memperbarui profil', 'Failed to update your profile'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={t('Ubah profil', 'Edit profile')} onClose={onClose}>
      <form onSubmit={save} className="space-y-3 text-sm">
        <label className="block">{t('Nama panggilan', 'Nickname')}<input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
        <label className="block">{t('Umur', 'Age')}<input required type="number" min={13} max={100} value={age} onChange={(e) => setAge(e.target.value)} className={input} /></label>
        <div>
          {t('Peran', 'Role')}
          <Select aria-label={t('Peran', 'Role')} value={role} onChange={(e) => setRole(e.target.value)} className="w-full">
            {Object.entries(roles).map(([key, pair]) => <option key={key} value={key}>{t(...pair)}</option>)}
            <option value="other">{t('Lainnya', 'Other')}</option>
          </Select>
          {role === 'other' && <input required maxLength={40} aria-label={t('Tulis peranmu', 'Your role')} placeholder={t('Tulis peranmu', 'Type your role')} value={other} onChange={(e) => setOther(e.target.value)} className={input} />}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={button}>{t('Batal', 'Cancel')}</button>
          <button type="submit" disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">{busy ? t('Menyimpan...', 'Saving...') : t('Simpan', 'Save')}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function AccountPage() {
  const t = useT()
  const user = auth.currentUser
  const docs = useDocs((s) => s.docs)
  const { paper, cvLang, set } = usePrefs()
  const name = useDisplayName()
  const profile = useProfile((s) => s.profile)
  const date = (value?: string) => (value ? new Date(value).toLocaleDateString(t('id-ID', 'en-US'), { dateStyle: 'long' }) : '-')
  const size = Math.ceil(new Blob([JSON.stringify(docs)]).size / 1024)
  const stats = [
    ['CV', docs.filter((d) => d.kind === 'cv').length],
    [t('Surat lamaran', 'Cover letters'), docs.filter((d) => d.kind === 'letter').length],
    [t('Slot terpakai', 'Slots used'), `${docs.length}/${maxDocs}`],
    [t('Penyimpanan', 'Storage'), `${size} KB / 1 MB`],
  ]

  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)

  const prefer = (change: { paper?: Paper; cvLang?: Lang }) => {
    set(change)
    toast(t('Preferensi disimpan', 'Preference saved'))
  }

  const destroyAccount = async () => {
    if (!(await confirmDelete(t('Hapus akun beserta semua data? Sisa token, termasuk yang dibeli, akan hangus.', 'Delete your account and all data? Remaining tokens, including purchased ones, will be lost.'), t('HAPUS', 'DELETE')))) return
    try {
      await deleteAccount()
      navigate('/dashboard', { replace: true })
      toast(t('Akun dihapus', 'Account deleted'))
    } catch {
      toast(t('Gagal menghapus akun', 'Failed to delete account'), 'error')
    }
  }

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const content = read(await file.text())
      if (!content.docs.length || content.docs.length > maxDocs || !content.docs.every(isDoc)) throw new Error('invalid')
      if (!(await confirmDialog(t('Ganti semua data sekarang?', 'Replace all current data?'), true))) return
      useDocs.setState({ docs: content.docs })
      if (content.prefs) usePrefs.setState(content.prefs)
      toast(t('Data dipulihkan', 'Data restored'))
    } catch {
      toast(t('File tidak valid', 'Invalid file'), 'error')
    } finally {
      input.value = ''
    }
  }

  const clear = async () => {
    if (!(await confirmDelete(t('Hapus semua CV dan surat di akun ini?', 'Delete every CV and letter in this account?'), t('HAPUS', 'DELETE')))) return
    useDocs.setState({ docs: [] })
    toast(t('Semua dokumen dihapus', 'All documents deleted'))
  }

  return (
    <div className="fade-up mx-auto max-w-2xl space-y-4">
      <section className={`${card} flex flex-wrap items-center gap-4`}>
        <img src={user?.photoURL ?? '/favicon.svg'} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full" />
        <div className="min-w-0">
          <h1 className="text-xl font-bold">{name}</h1>
          <p className="truncate text-sm text-slate-500">{user?.email}</p>
          {profile && <p className="mt-1 text-xs font-medium text-teal-700">{roleLabel(profile.role, t)}, {profile.age} {t('tahun', 'years old')}</p>}
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setEditing(true)} className={button}>{t('Ubah profil', 'Edit profile')}</button>
          <button type="button" onClick={logout} className={button}>{t('Keluar', 'Sign out')}</button>
        </div>
        <p className="w-full border-t border-slate-100 pt-3 text-xs text-slate-500">
          {t('Bergabung', 'Joined')}: {date(user?.metadata.creationTime)} • {t('Terakhir masuk', 'Last sign in')}: {date(user?.metadata.lastSignInTime)}
        </p>
      </section>
      {editing && <EditProfile onClose={() => setEditing(false)} />}
      <section className={`${card} grid grid-cols-2 gap-3 sm:grid-cols-4`}>
        {stats.map(([title, value]) => (
          <div key={title}>
            <p className="text-xs text-slate-500">{title}</p>
            <p className="text-lg font-bold">{value}</p>
          </div>
        ))}
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t('Tampilan', 'Appearance')}</h2>
        <div className="flex items-center justify-between text-sm">{t('Bahasa website', 'Website language')}<LangSwitch /></div>
        <div className="flex items-center justify-between text-sm">{t('Mode terang atau gelap', 'Light or dark mode')}<ThemeSwitch /></div>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t('Bawaan dokumen baru', 'New document defaults')}</h2>
        <div className="flex flex-wrap gap-2">
          <Select aria-label={t('Ukuran kertas', 'Paper size')} value={paper} onChange={(e) => prefer({ paper: e.target.value as Paper })} className={select}>
            {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
          </Select>
          <Select aria-label={t('Bahasa dokumen', 'Document language')} value={cvLang} onChange={(e) => prefer({ cvLang: e.target.value as Lang })} className={select}>
            <option value="id">{t('Dokumen: Indonesia', 'Document: Indonesian')}</option>
            <option value="en">{t('Dokumen: Inggris', 'Document: English')}</option>
          </Select>
        </div>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t('Cadangan data', 'Data backup')}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { backup(); toast(t('Cadangan diunduh', 'Backup downloaded')) }} className={button}>{t('Unduh cadangan', 'Download backup')}</button>
          <label className={button}>
            {t('Pulihkan', 'Restore')}
            <input type="file" accept=".json" onChange={restore} className="hidden" />
          </label>
        </div>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold text-red-600">{t('Hapus data', 'Delete data')}</h2>
        <button type="button" onClick={clear} className={`${button} text-red-600`}>{t('Hapus semua dokumen', 'Delete all documents')}</button>
        <button type="button" onClick={destroyAccount} className={`${button} ml-2 border-red-300 text-red-600`}>{t('Hapus akun', 'Delete account')}</button>
      </section>
    </div>
  )
}