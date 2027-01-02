import { useEffect } from 'react'
import { create } from 'zustand'
import { auth } from '../firebase'
import { useAdmin } from './useAdmin'

export type Notif = {
  id: string; type: 'welcome' | 'starter' | 'adjust' | 'paid' | 'pending' | 'failed' | 'reply'
  at: number; tokens?: number; price?: number; text?: string; unread: boolean
}

const useStore = create<{ uid: string; items: Notif[]; loaded: boolean }>()(() => ({ uid: '', items: [], loaded: false }))

const call = async (method: 'GET' | 'PATCH') =>
  fetch('/api/notif', { method, headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}` } })

export async function loadNotifs() {
  const uid = auth.currentUser?.uid
  if (!uid) return
  try {
    const res = await call('GET')
    if (res.ok) useStore.setState({ uid, items: (await res.json()).items, loaded: true })
  } catch (e) {
    console.error(e)
  }
}

export async function markNotifsRead() {
  useStore.setState((s) => ({ items: s.items.map((i) => ({ ...i, unread: false })) }))
  await call('PATCH').catch(console.error)
}

// Admin tidak punya notifikasi
export function useNotif() {
  const admin = useAdmin()
  const { uid, items, loaded } = useStore()
  const mine = admin === false && uid === auth.currentUser?.uid ? items : []
  return { items: mine, loaded, unread: mine.filter((i) => i.unread).length }
}

// Dipasang sekali di Layout: cek saat dibuka, tiap 2 menit, dan saat kembali ke tab ini
export function useWatchNotifs() {
  const admin = useAdmin()
  useEffect(() => {
    if (admin !== false) return
    const refresh = () => { if (!document.hidden) loadNotifs() }
    refresh()
    const timer = window.setInterval(refresh, 120_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [admin])
}