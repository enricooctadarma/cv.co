import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { auth, db } from '../firebase'
import { useT } from '../i18n'

type Entry = { id: string; type: 'starter' | 'purchase' | 'download' | 'admin'; amount: number; at?: { toMillis: () => number } }

export default function TokenHistory() {
  const t = useT()
  const [items, setItems] = useState<Entry[]>([])

  useEffect(() => onSnapshot(
    query(collection(db, 'tokenLog'), where('uid', '==', auth.currentUser!.uid)),
    (snap) => setItems(snap.docs.map((d) => ({ ...(d.data() as Entry), id: d.id })).sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0))),
    console.error,
  ), [])

  const labels = { starter: t('Token gratis', 'Free tokens'), purchase: t('Pembelian', 'Purchase'), download: t('Unduh PDF', 'PDF download'), admin: t('Koreksi admin', 'Admin adjustment') }
  if (!items.length) return null
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
      <h2 className="mb-2 font-bold">{t('Riwayat token', 'Token history')}</h2>
      {items.slice(0, 20).map((e) => (
        <div key={e.id} className="flex justify-between gap-3 border-t border-slate-100 py-2">
          <div>
            <p className="font-medium">{labels[e.type]}</p>
            <p className="text-xs text-slate-500">{e.at ? new Date(e.at.toMillis()).toLocaleString(t('id-ID', 'en-US'), { dateStyle: 'medium', timeStyle: 'short' }) : '-'}</p>
          </div>
          <span className={`font-bold ${e.amount > 0 ? 'text-teal-700' : 'text-red-600'}`}>{e.amount > 0 ? `+${e.amount}` : e.amount}</span>
        </div>
      ))}
    </section>
  )
}