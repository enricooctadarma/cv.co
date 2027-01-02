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

export async function claimStarter() {
  const res = await fetch('/api/wallet', { method: 'POST', headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}` } })
  if (res.ok) return 'ok' as const
  if (res.status === 409) return 'claimed' as const
  throw new Error(String(res.status))
}