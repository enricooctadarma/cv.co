import { useEffect } from 'react'
import { create } from 'zustand'
import { auth } from '../firebase'

// Yang menentukan admin atau bukan adalah server (ADMIN_EMAILS), bukan browser
const useStore = create<{ uid: string; admin: boolean | null }>()(() => ({ uid: '', admin: null }))

async function check(uid: string) {
  useStore.setState({ uid, admin: null })
  let admin = false
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'me' }),
    })
    admin = res.ok
  } catch (e) {
    console.error(e)
  }
  if (useStore.getState().uid === uid) useStore.setState({ admin })
}

// null berarti masih dicek
export function useAdmin() {
  const uid = auth.currentUser?.uid ?? ''
  const state = useStore()
  useEffect(() => {
    if (uid && useStore.getState().uid !== uid) check(uid)
  }, [uid])
  return state.uid === uid ? state.admin : null
}