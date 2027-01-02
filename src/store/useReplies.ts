import { useEffect } from 'react'
import { create } from 'zustand'
import { auth } from '../firebase'

export type Reply = { id: string; category: string; message: string; status: string; reply: string; unread: boolean; createdAt: number }

const useStore = create<{ uid: string; items: Reply[] }>()(() => ({ uid: '', items: [] }))

const call = async (method: 'GET' | 'PATCH') =>
  fetch('/api/report', { method, headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}` } })

export async function loadReplies() {
  const uid = auth.currentUser?.uid
  if (!uid) return
  try {
    const res = await call('GET')
    if (res.ok) useStore.setState({ uid, items: (await res.json()).items })
  } catch (e) {
    console.error(e)
  }
}

export async function markRead() {
  useStore.setState((s) => ({ items: s.items.map((i) => ({ ...i, unread: false })) }))
  await call('PATCH').catch(console.error)
}

export function useReplies() {
  const { uid, items } = useStore()
  const mine = uid === auth.currentUser?.uid ? items : []
  return { items: mine, unread: mine.filter((i) => i.unread).length }
}

// Dipasang sekali di Layout: cek saat dibuka, tiap 2 menit, dan saat kembali ke tab ini
export function useWatchReplies() {
  useEffect(() => {
    const refresh = () => { if (!document.hidden) loadReplies() }
    refresh()
    const timer = window.setInterval(refresh, 120_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
}