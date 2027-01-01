import { signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { create } from 'zustand'
import { auth, db } from './firebase'
import { emptyData, useCvStore } from './store/useCvStore'
import { emptyLetter, useLetterStore } from './store/useLetterStore'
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
  const body = JSON.parse(JSON.stringify({ cv: useCvStore.getState().data, letter: useLetterStore.getState().info, prefs: usePrefs.getState() }))
  try {
    await setDoc(ref(uid), body)
    if (sent !== version) return
    localStorage.removeItem('cv_co_dirty')
    useSync.setState({ status: 'saved' })
  } catch {
    useSync.setState({ status: 'error' })
  }
}

export function stopSync() {
  run++
  window.clearTimeout(timer)
  stops.forEach((stop) => stop())
  stops = []
}

function clearLocal() {
  useCvStore.setState({ data: emptyData })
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
  if (snap.exists() && !pending) {
    const saved = snap.data()
    useCvStore.setState({ data: { ...emptyData, ...saved.cv } })
    useLetterStore.setState({ info: { ...emptyLetter, ...saved.letter } })
    usePrefs.setState(saved.prefs ?? {})
  }
  localStorage.setItem('cv_co_owner', uid)

  const changed = () => {
    version++
    localStorage.setItem('cv_co_dirty', '1')
    useSync.setState({ status: 'saving' })
    window.clearTimeout(timer)
    timer = window.setTimeout(() => push(uid), 1500)
  }
  stops = [useCvStore.subscribe(changed), useLetterStore.subscribe(changed), usePrefs.subscribe(changed)]
  if (!snap.exists() || pending) changed()
  return true
}

export async function logout() {
  const uid = auth.currentUser?.uid
  if (uid && localStorage.getItem('cv_co_dirty')) {
    await Promise.race([push(uid), new Promise((done) => setTimeout(done, 5000))])
    if (localStorage.getItem('cv_co_dirty') && !window.confirm('Perubahan terakhir belum tersimpan. Tetap keluar?')) return
  }
  stopSync()
  await signOut(auth)
  clearLocal()
}