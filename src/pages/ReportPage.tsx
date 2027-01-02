import { useEffect, useState, type FormEvent } from 'react'
import { loadReplies, markRead, useReplies } from '../store/useReplies'
import { toast } from '../components/Feedback'
import Select from '../components/Select'
import { auth } from '../firebase'
import { useT } from '../i18n'

const field = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900'

export default function ReportPage() {
  const t = useT()
  const [category, setCategory] = useState('pembayaran')
  const [orderId, setOrderId] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { items, unread } = useReplies()
  // Penanda "Baru" tetap terlihat selama halaman ini terbuka
  const [fresh, setFresh] = useState<string[]>([])

  useEffect(() => { loadReplies() }, [])
  useEffect(() => {
    if (!unread) return
    setFresh(items.filter((i) => i.unread).map((i) => i.id))
    markRead()
  }, [unread, items])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, orderId, message }),
      })
      if (res.status === 429) return toast(t('Batas laporan hari ini sudah habis', 'Daily report limit reached'), 'info')
      if (!res.ok) throw new Error()
      setMessage('')
      setOrderId('')
      toast(t('Laporan terkirim', 'Report sent'))
      loadReplies()
    } catch {
      toast(t('Gagal mengirim. Coba lagi.', 'Could not send. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
    <form onSubmit={send} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
      <h1 className="text-xl font-bold">{t('Laporkan masalah', 'Report a problem')}</h1>
      <p className="text-slate-500">{t('Balasan admin muncul di halaman ini.', 'Admin replies appear on this page.')}</p>
      <div>
        <p>{t('Kategori', 'Category')}</p>
        <Select aria-label={t('Kategori', 'Category')} value={category} onChange={(e) => setCategory(e.target.value)} className="w-full">
          <option value="pembayaran">{t('Pembayaran', 'Payment')}</option>
          <option value="unduhan">{t('Unduhan', 'Download')}</option>
          <option value="akun">{t('Akun', 'Account')}</option>
          <option value="lainnya">{t('Lainnya', 'Other')}</option>
        </Select>
      </div>
      <label className="block">{t('Nomor pesanan (opsional)', 'Order ID (optional)')}<input maxLength={60} value={orderId} onChange={(e) => setOrderId(e.target.value)} className={field} /></label>
      <label className="block">{t('Ceritakan masalahnya', 'Describe the problem')}<textarea required minLength={10} maxLength={1000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={field} /></label>
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-teal-700 py-3 font-medium text-white disabled:opacity-40">{busy ? t('Mengirim...', 'Sending...') : t('Kirim', 'Send')}</button>
    </form>

    {items.length > 0 && (
      <section className="space-y-3 text-sm">
        <h2 className="text-lg font-bold">{t('Laporanmu', 'Your reports')}</h2>
        {items.map((r) => (
          <article key={r.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="flex justify-between gap-2 text-xs text-slate-500">
              <span>{r.category} · {new Date(r.createdAt).toLocaleDateString(t('id-ID', 'en-US'), { dateStyle: 'medium' })}</span>
              <span className="font-bold">{fresh.includes(r.id) && <span className="mr-2 text-red-600">{t('Baru', 'New')}</span>}{r.status}</span>
            </p>
            <p className="whitespace-pre-wrap break-words">{r.message}</p>
            {r.reply && (
              <div className="rounded-xl bg-teal-50 p-3">
                <p className="text-xs font-bold">{t('Balasan admin', 'Admin reply')}</p>
                <p className="whitespace-pre-wrap break-words">{r.reply}</p>
              </div>
            )}
          </article>
        ))}
      </section>
    )}
    </div>
  )
}