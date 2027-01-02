import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Celebration from '../components/Celebration'
import { Modal, toast } from '../components/Feedback'
import { auth, db } from '../firebase'
import { useT } from '../i18n'
import { downloadReceipt } from '../pdf/receiptPdf'
import { claimStarter } from '../store/useProfile'

const packs = [
  { name: ['Hemat', 'Saver'] as const, tokens: 20, price: 10000 },
  { name: ['Populer', 'Popular'] as const, tokens: 50, price: 20000 },
  { name: ['Puas', 'Max'] as const, tokens: 100, price: 35000 },
]

type Order = { id: string; tokens: number; price: number; status: 'pending' | 'paid' | 'failed'; createdAt?: { toMillis: () => number } }
type Wallet = { balance: number; starterClaimed: boolean }

export default function TopUpPage() {
  const t = useT()
  const navigate = useNavigate()
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState(1)
  const [celebrate, setCelebrate] = useState(false)

  useEffect(() => onSnapshot(
    doc(db, 'wallets', auth.currentUser!.uid),
    (snap) => setWallet({ balance: 0, starterClaimed: false, ...snap.data() }),
    () => setFailed(true),
  ), [])

  const [orders, setOrders] = useState<Order[]>([])
  const [qr, setQr] = useState<{ orderId: string; qrUrl: string; until: number } | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => onSnapshot(
    query(collection(db, 'orders'), where('uid', '==', auth.currentUser!.uid)),
    (snap) => setOrders(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })).sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))),
    () => setOrders([]),
  ), [])

  // Tutup QR begitu status pesanan berubah
  const current = orders.find((o) => o.id === qr?.orderId)
  useEffect(() => {
    if (!current || current.status === 'pending') return
    setQr(null)
    if (current.status === 'paid') toast(t(`${current.tokens} token masuk ke saldomu`, `${current.tokens} tokens added`))
    else toast(t('Pembayaran gagal atau kedaluwarsa', 'Payment failed or expired'), 'error')
  }, [current?.status])

  useEffect(() => {
    if (!qr) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [qr])
  const [bill, setBill] = useState<string | null>(null)
  const receipt = orders.find((o) => o.id === bill)
  const statusText = { pending: t('Menunggu', 'Pending'), paid: t('Berhasil', 'Paid'), failed: t('Gagal', 'Failed') }

  const receiptRows: string[][] = !receipt ? [] : [
    [t('Nomor pesanan', 'Order ID'), receipt.id],
    [t('Tanggal', 'Date'), receipt.createdAt ? new Date(receipt.createdAt.toMillis()).toLocaleString(t('id-ID', 'en-US')) : '-'],
    [t('Paket', 'Pack'), `${receipt.tokens} token`],
    [t('Metode', 'Method'), 'QRIS'],
    ['Total', `Rp${receipt.price.toLocaleString('id-ID')}`],
    ['Status', statusText[receipt.status]],
  ]
  const saveReceipt = () => downloadReceipt(t('Bukti pembayaran', 'Payment receipt'), receipt!.id, receiptRows)
    .then(() => toast(t('Bukti diunduh', 'Receipt downloaded')))
    .catch(() => toast(t('Gagal membuat PDF', 'Failed to create the PDF'), 'error'))

  const checkStatus = async (orderId: string, quiet = false) => {
    try {
      const res = await fetch('/api/pay', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ check: orderId }),
      })
      if (!res.ok) throw new Error()
      const { status } = await res.json()
      if (!quiet) toast(status === 'paid' ? t('Pembayaran berhasil', 'Payment received') : status === 'failed' ? t('Pembayaran gagal', 'Payment failed') : t('Belum dibayar', 'Not paid yet'), status === 'paid' ? 'success' : 'info')
    } catch {
      if (!quiet) toast(t('Gagal memeriksa status', 'Could not check the status'), 'error')
    }
  }

  // Selama QR terbuka, periksa otomatis tiap 5 detik
  useEffect(() => {
    if (!qr) return
    const timer = window.setInterval(() => { if (Date.now() < qr.until) checkStatus(qr.orderId, true) }, 5000)
    return () => window.clearInterval(timer)
  }, [qr])
  const left = qr ? Math.max(0, Math.round((qr.until - now) / 1000)) : 0

  const pay = async () => {
    setBusy(true)
    try {
      const res = await fetch('/api/pay', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pack: picked }),
      })
      const data = await res.json()
      if (res.status === 429) return toast(t('Terlalu banyak QR. Coba lagi 15 menit lagi.', 'Too many QR codes. Try again in 15 minutes.'), 'info')
      if (!res.ok) throw new Error(data.code ?? data.error)
      setNow(Date.now())
      setQr({ ...data, until: Date.now() + 15 * 60 * 1000 })
      toast(t('QR dibuat', 'QR created'))
    } catch (e) {
      toast(`${t('Gagal membuat QR', 'Failed to create the QR')} (${(e as Error).message})`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const claim = async () => {
    setBusy(true)
    try {
      if ((await claimStarter()) === 'ok') setCelebrate(true)
      else toast(t('Token starter untuk email ini sudah pernah diklaim', 'This email already claimed the starter tokens'), 'error')
    } catch {
      toast(t('Gagal klaim. Coba lagi.', 'Claim failed. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('Token', 'Tokens')}</h1>
        <p role="status" className="mt-1 text-sm text-slate-500">
          {failed ? t('Saldo tidak bisa dimuat. Muat ulang halaman.', 'Could not load your balance. Reload the page.')
            : wallet ? t(`Saldo kamu: ${wallet.balance} token`, `Your balance: ${wallet.balance} tokens`) : t('Memuat...', 'Loading...')}
        </p>
      </div>

      {wallet && !wallet.starterClaimed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-600 bg-white p-5">
          <p className="text-sm">{t('Akun baru dapat 100 token, cukup untuk 10 unduhan.', 'New accounts get 100 tokens, enough for 10 downloads.')}</p>
          <button type="button" onClick={claim} disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
            {busy ? t('Mengklaim...', 'Claiming...') : t('Klaim 100 token', 'Claim 100 tokens')}
          </button>
        </div>
      )}

      <fieldset className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <legend className="sr-only">{t('Pilih paket', 'Choose a pack')}</legend>
        {packs.map((p, i) => (
          <label key={p.tokens} className={`flex cursor-pointer items-center gap-3 p-4 ${picked === i ? 'bg-teal-50 text-slate-900' : ''}`}>
            <input type="radio" name="pack" checked={picked === i} onChange={() => setPicked(i)} className="accent-teal-700" />
            <span className="flex-1">
              <span className="block font-bold">{p.tokens} token</span>
              <span className="text-xs text-slate-500">{t(p.name[0], p.name[1])}, {t(`${p.tokens / 10} unduhan`, `${p.tokens / 10} downloads`)}</span>
            </span>
            <span className="font-medium">Rp{p.price.toLocaleString('id-ID')}</span>
          </label>
        ))}
      </fieldset>

      <button type="button" onClick={pay} disabled={busy} className="w-full rounded-xl bg-teal-700 py-3 font-medium text-white disabled:opacity-40">
        {busy ? t('Memproses...', 'Processing...') : t('Bayar dengan QRIS', 'Pay with QRIS')}
      </button>

      {orders.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
          <h2 className="mb-2 font-bold">{t('Riwayat', 'History')}</h2>
          {orders.slice(0, 10).map((o) => (
            <div key={o.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 py-3">
              <div className="mr-auto">
                <p className="font-medium">{o.tokens} token, Rp{o.price.toLocaleString('id-ID')}</p>
                <p className="text-xs text-slate-500">{o.createdAt ? new Date(o.createdAt.toMillis()).toLocaleString(t('id-ID', 'en-US'), { dateStyle: 'medium', timeStyle: 'short' }) : '-'}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${{ pending: 'bg-amber-50 text-amber-700', paid: 'bg-teal-50 text-teal-800', failed: 'bg-red-50 text-red-600' }[o.status]}`}>{statusText[o.status]}</span>
              {o.status === 'pending' && <button type="button" onClick={() => checkStatus(o.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs">{t('Periksa status', 'Check status')}</button>}
              <button type="button" onClick={() => setBill(o.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs">{t('Struk', 'Receipt')}</button>
            </div>
          ))}
        </section>
      )}

      {celebrate && <Celebration onClose={() => navigate('/dashboard')} />}

      {receipt && (
        <Modal title={t('Struk pembayaran', 'Payment receipt')} onClose={() => setBill(null)}>
          <dl className="space-y-2 text-sm">
            {receiptRows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="break-all text-right font-medium">{v}</dd></div>
            ))}
          </dl>
          {receipt.status === 'paid' && (
            <button type="button" onClick={saveReceipt} className="mt-4 w-full rounded-lg bg-teal-700 py-2 text-sm font-medium text-white">{t('Unduh PDF', 'Download PDF')}</button>
          )}
          <button type="button" onClick={() => setBill(null)} className="mt-2 w-full rounded-lg border border-slate-300 py-2 text-sm">{t('Tutup', 'Close')}</button>
        </Modal>
      )}

      {qr && (
        <Modal title={t('Scan QRIS', 'Scan QRIS')} onClose={() => setQr(null)}>
          <div className="space-y-3 text-center text-sm">
            <img src={qr.qrUrl} alt="QRIS" className="mx-auto w-64 max-w-full rounded-lg bg-white p-2" />
            <p>{left ? `${t('Berlaku', 'Expires in')} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : t('QR kedaluwarsa, buat yang baru.', 'QR expired, create a new one.')}</p>
            <a href={qr.qrUrl} target="_blank" rel="noreferrer" className="block underline">{t('Buka gambar QR', 'Open QR image')}</a>
            <button type="button" onClick={() => checkStatus(qr.orderId)} className="mr-2 rounded-lg bg-teal-700 px-4 py-2 text-white">{t('Periksa status', 'Check status')}</button>
            <button type="button" onClick={() => setQr(null)} className="rounded-lg border border-slate-300 px-4 py-2">{t('Tutup', 'Close')}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}