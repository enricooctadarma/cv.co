import { signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { create } from 'zustand'
import { confirmDialog, toast } from './components/Feedback'
import { auth, db } from './firebase'
import { emptyCvState, useCvStore } from './store/useCvStore'
import { emptyLetter, useLetterStore } from './store/useLetterStore'
import { fromLegacy, upgradeDocs, useDocs, type Legacy } from './store/useDocs'
import { usePrefs } from './store/usePrefs'

export const useSync = create<{ status: 'saved' | 'saving' | 'error' }>()(() => ({ status: 'saved' }))

let stops: (() => void)[] = []
let timer: number | undefined
let run = 0
let version = 0

const ref = (uid: string) => doc(db, 'users', uid, 'app', 'data')

async function push(uid: string) {
  window.clearTimeout(timer)
  const sent = version
  const body = JSON.parse(JSON.stringify({ docs: useDocs.getState().docs, prefs: usePrefs.getState() }))
  if (new Blob([JSON.stringify(body)]).size > 950_000) {
    useSync.setState({ status: 'error' })
    toast(usePrefs.getState().lang === 'id' ? 'Data terlalu besar. Hapus beberapa dokumen atau foto.' : 'Data is too large. Remove some documents or photos.', 'error')
    return
  }
  try {
    await setDoc(ref(uid), body)
    if (sent !== version) return
    localStorage.removeItem('cv_co_dirty')
    useSync.setState({ status: 'saved' })
  } catch {
    useSync.setState({ status: 'error' })
    toast(usePrefs.getState().lang === 'id' ? 'Gagal menyimpan data' : 'Failed to save data', 'error')
  }
}

export function stopSync() {
  run++
  window.clearTimeout(timer)
  stops.forEach((stop) => stop())
  stops = []
}

function clearLocal() {
  useDocs.setState({ docs: [] })
  useCvStore.setState(emptyCvState)
  useLetterStore.setState({ info: emptyLetter })
  localStorage.removeItem('cv_co_dirty')
  localStorage.removeItem('cv_co_owner')
}

export async function startSync(uid: string) {
  stopSync()
  const id = run
  const snap = await getDoc(ref(uid))
  if (id !== run) return false

  const owner = localStorage.getItem('cv_co_owner')
  const pending = owner === uid && !!localStorage.getItem('cv_co_dirty')
  if (owner && owner !== uid) clearLocal()
  const saved = snap.data()
  if (saved && !pending) {
    useDocs.setState({ docs: saved.docs ? upgradeDocs(saved.docs) : fromLegacy(saved as Legacy) })
    usePrefs.setState(saved.prefs ?? {})
  } else if (localStorage.getItem('cv_co_docs') === null) {
    const { id: cvId, name, data, others } = useCvStore.getState()
    useDocs.setState({
      docs: fromLegacy({ cv: data, cvs: { id: cvId, name, others }, letter: useLetterStore.getState().info, prefs: usePrefs.getState() }),
    })
  }
  localStorage.setItem('cv_co_owner', uid)

  const changed = () => {
    version++
    localStorage.setItem('cv_co_dirty', '1')
    useSync.setState({ status: 'saving' })
    window.clearTimeout(timer)
    timer = window.setTimeout(() => push(uid), 1500)
  }
  stops = [useDocs.subscribe(changed), usePrefs.subscribe(changed)]
  if (!saved?.docs || pending) changed()
  return true
}

export async function logout() {
  const id = usePrefs.getState().lang === 'id'
  if (!(await confirmDialog(id ? 'Keluar dari akun?' : 'Sign out?', true))) return
  const uid = auth.currentUser?.uid
  if (uid && localStorage.getItem('cv_co_dirty')) {
    await Promise.race([push(uid), new Promise((done) => setTimeout(done, 5000))])
    if (localStorage.getItem('cv_co_dirty') && !(await confirmDialog(usePrefs.getState().lang === 'id' ? 'Perubahan terakhir belum tersimpan. Tetap keluar?' : 'Your last changes are not saved. Sign out anyway?', true))) return
  }
  stopSync()
  await signOut(auth)
  clearLocal()
  toast(usePrefs.getState().lang === 'id' ? 'Berhasil keluar' : 'Signed out')
}

export async function deleteAccount() {
  const user = auth.currentUser
  if (!user) return
  stopSync() // supaya tidak ada simpan otomatis yang membuat data lagi
  try {
    const res = await fetch('/api/account', { method: 'DELETE', headers: { Authorization: `Bearer ${await user.getIdToken()}` } })
    if (!res.ok) throw new Error(String(res.status))
  } catch (e) {
    await startSync(user.uid)
    throw e
  }
  clearLocal()
  await signOut(auth)
}