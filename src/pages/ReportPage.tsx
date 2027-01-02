import { useState, type FormEvent } from 'react'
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
    } catch {
      toast(t('Gagal mengirim. Coba lagi.', 'Could not send. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={send} className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
      <h1 className="text-xl font-bold">{t('Laporkan masalah', 'Report a problem')}</h1>
      <p className="text-slate-500">{t('Balasan dikirim ke email akunmu.', 'We reply to your account email.')}</p>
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
  )
}