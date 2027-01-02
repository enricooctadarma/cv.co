import { updateProfile } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { create } from 'zustand'
import { auth, db } from '../firebase'

export type Profile = { name: string; age: number; role: string }
type State = { uid: string; profile: Profile | null; loaded: boolean }

export const useProfile = create<State>()(() => ({ uid: '', profile: null, loaded: false }))

const ref = (uid: string) => doc(db, 'users', uid, 'profile', 'info')

export async function loadProfile(uid: string) {
  if (useProfile.getState().uid !== uid) useProfile.setState({ uid, profile: null, loaded: false })
  const snap = await getDoc(ref(uid))
  if (useProfile.getState().uid === uid) useProfile.setState({ profile: (snap.data() as Profile | undefined) ?? null, loaded: true })
}

export async function saveProfile(profile: Profile) {
  const user = auth.currentUser!
  await setDoc(ref(user.uid), profile)
  await updateProfile(user, { displayName: profile.name })
  useProfile.setState({ uid: user.uid, profile, loaded: true })
}

// Nama yang ditampilkan: nama panggilan dari profil, kalau belum ada pakai nama Google
export function useDisplayName() {
  const name = useProfile((s) => (s.uid === auth.currentUser?.uid ? s.profile?.name : undefined))
  return name ?? auth.currentUser?.displayName ?? ''
}

const wallet = async (body?: object) =>
  fetch('/api/wallet', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })

// Starter dicatat per email di server, jadi akun yang dihapus lalu dibuat lagi tidak berhak
export async function starterAvailable() {
  const snap = await getDoc(doc(db, 'wallets', auth.currentUser!.uid))
  if (snap.data()?.starterClaimed) return false
  const res = await wallet({ check: true })
  if (!res.ok) throw new Error(String(res.status))
  return !!(await res.json()).eligible
}

export async function claimStarter() {
  const res = await wallet()
  if (res.ok) return 'ok' as const
  if (res.status === 409) return 'claimed' as const
  throw new Error(String(res.status))
}