import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useT } from '../i18n'
import { useAdmin } from '../store/useAdmin'
import { loadNotifs, markNotifsRead, useNotif, type Notif } from '../store/useNotif'

export default function NotifPage() {
  const t = useT()
  const admin = useAdmin()
  const { items, loaded, unread } = useNotif()
  // Penanda "Baru" tetap terlihat selama halaman ini terbuka
  const [fresh, setFresh] = useState<string[]>([])

  useEffect(() => { loadNotifs() }, [])
  useEffect(() => {
    if (!unread) return
    setFresh((old) => [...old, ...items.filter((i) => i.unread).map((i) => i.id)])
    markNotifsRead()
  }, [unread, items])

  if (admin) return <Navigate to="/dashboard" replace />

  const describe = (n: Notif): [string, string, string] => {
    const price = `Rp${(n.price ?? 0).toLocaleString('id-ID')}`
    const amount = n.tokens ?? 0
    switch (n.type) {
      case 'welcome': return [t('Akun berhasil dibuat', 'Account created'), t('Selamat datang di CV.Enrico. Mulai buat CV pertamamu.', 'Welcome to CV.Enrico. Start your first CV.'), '/dashboard']
      case 'starter': return [t('Token gratis diterima', 'Free tokens received'), t(`${amount} token sudah masuk ke saldomu.`, `${amount} tokens were added to your balance.`), '/token']
      case 'adjust': return [
        amount > 0 ? t('Token ditambahkan admin', 'Tokens added by admin') : t('Token dikurangi admin', 'Tokens removed by admin'),
        `${amount > 0 ? '+' : ''}${amount} token${n.text ? ` · ${n.text}` : ''}`, '/token']
      case 'paid': return [t('Top up berhasil', 'Top up successful'), t(`${amount} token (${price}) sudah masuk.`, `${amount} tokens (${price}) were added.`), '/token']
      case 'pending': return [t('Menunggu pembayaran', 'Waiting for payment'), t(`Top up ${amount} token (${price}) belum dibayar.`, `Top up of ${amount} tokens (${price}) is not paid yet.`), '/token']
      case 'failed': return [t('Top up gagal', 'Top up failed'), t(`Pembayaran ${price} gagal atau kedaluwarsa.`, `Payment of ${price} failed or expired.`), '/token']
      default: return [t('Balasan dari admin', 'Reply from admin'), n.text ?? '', '/lapor']
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-3 text-sm">
      <h1 className="text-xl font-bold">{t('Notifikasi', 'Notifications')}</h1>
      {!items.length && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">{loaded ? t('Belum ada notifikasi.', 'No notifications yet.') : t('Memuat...', 'Loading...')}</p>}
      {[...items].sort((a, b) => b.at - a.at).map((n) => {
        const [title, body, to] = describe(n)
        return (
          <Link key={n.id} to={to} className="block rounded-2xl border border-slate-200 bg-white p-4 hover:bg-slate-50">
            <p className="flex justify-between gap-3">
              <span className="font-bold">{title}</span>
              {fresh.includes(n.id) && <span className="text-xs font-bold text-red-600">{t('Baru', 'New')}</span>}
            </p>
            <p className="mt-1 break-words text-slate-600">{body}</p>
            <p className="mt-1 text-xs text-slate-400">{new Date(n.at).toLocaleString(t('id-ID', 'en-US'), { dateStyle: 'medium', timeStyle: 'short' })}</p>
          </Link>
        )
      })}
    </div>
  )
}