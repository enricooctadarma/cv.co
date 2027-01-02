import { useSettings } from '../store/useSettings'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Celebration from '../components/Celebration'
import { Modal, toast } from '../components/Feedback'
import { auth, db } from '../firebase'
import TokenHistory from '../components/TokenHistory'
import { useT } from '../i18n'
import { downloadReceipt } from '../pdf/receiptPdf'
import { claimStarter } from '../store/useProfile'

const packNames = [
  ['Hemat', 'Saver'] as const,
  ['Populer', 'Popular'] as const,
  ['Puas', 'Max'] as const,
]

type Order = { id: string; tokens: number; price: number; status: 'pending' | 'paid' | 'failed'; qrUrl?: string; createdAt?: { toMillis: () => number } }
const LIFETIME = 15 * 60 * 1000 // masa berlaku QR, sama dengan di api/pay.ts
type Wallet = { balance: number; starterClaimed: boolean }

export default function TopUpPage() {
  const { packs: prices, starter, cost } = useSettings()
  const packs = prices.map((p, i) => ({ ...p, name: packNames[i] }))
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
  // Pesanan yang modalnya sedang terbuka. qrUrl dipakai selama data pesanan belum termuat.
  const [open, setOpen] = useState<{ id: string; qrUrl?: string; until?: number } | null>(null)
  const [note, setNote] = useState('')
  const [checking, setChecking] = useState(false)
  const [creating, setCreating] = useState(false)
  // Selama modal pesanan baru terbuka, riwayat ditahan seperti sebelum tombol bayar ditekan
  const [frozen, setFrozen] = useState<string[] | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => onSnapshot(
    query(collection(db, 'orders'), where('uid', '==', auth.currentUser!.uid)),
    (snap) => setOrders(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })).sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))),
    () => setOrders([]),
  ), [])

  const current = orders.find((o) => o.id === open?.id)
  const status = current?.status ?? 'pending'
  const qrUrl = current?.qrUrl ?? open?.qrUrl
  const until = current?.createdAt ? current.createdAt.toMillis() + LIFETIME : (open?.until ?? 0)
  const left = Math.max(0, Math.round((until - now) / 1000))

  useEffect(() => {
    if (!open) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [open])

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

  // Hasilnya ditampilkan di dalam modal, bukan lewat notifikasi
  const checkStatus = async (orderId: string, quiet = false) => {
    if (!quiet) {
      setChecking(true)
      setNote('')
    }
    try {
      const res = await fetch('/api/pay', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ check: orderId }),
      })
      if (!res.ok) throw new Error()
      const result = (await res.json()).status
      // Status berhasil atau gagal tampil otomatis dari data pesanan
      if (!quiet && result === 'pending') setNote(t('Pembayaran belum diterima. Selesaikan scan QR, lalu periksa lagi.', 'Payment not received yet. Scan the QR, then check again.'))
    } catch {
      if (!quiet) setNote(t('Gagal memeriksa status. Coba lagi.', 'Could not check the status. Try again.'))
    } finally {
      if (!quiet) setChecking(false)
    }
  }

  // Notifikasi begitu pembayaran pesanan yang sedang dibuka berhasil
  useEffect(() => {
    if (open && status === 'paid') toast(t('Pembayaran berhasil', 'Payment successful'))
  }, [open?.id, status])

  const close = () => {
    if (status === 'paid') toast(t(`Saldo berhasil ditambah ${current?.tokens} token`, `${current?.tokens} tokens added to your balance`))
    setOpen(null)
    setFrozen(null)
  }
  const history = frozen ? orders.filter((o) => frozen.includes(o.id)) : orders

  const show = (id: string, extra?: { qrUrl: string; until: number }) => {
    setNote('')
    setOpen({ id, ...extra })
  }

  // Selama QR terbuka dan belum dibayar, periksa otomatis tiap 5 detik
  useEffect(() => {
    if (!open || status !== 'pending') return
    const timer = window.setInterval(() => { if (Date.now() < until) checkStatus(open.id, true) }, 5000)
    return () => window.clearInterval(timer)
  }, [open, status, until])

  const pay = async () => {
    setBusy(true)
    setCreating(true)
    setFrozen(orders.map((o) => o.id))
    let created = false
    try {
      const res = await fetch('/api/pay', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pack: picked }),
      })
      const data = await res.json()
      if (res.status === 429) return toast(t('Terlalu banyak QR. Coba lagi 15 menit lagi.', 'Too many QR codes. Try again in 15 minutes.'), 'info')
      if (!res.ok) throw new Error(data.code ?? data.error)
      show(data.orderId, { qrUrl: data.qrUrl, until: Date.now() + LIFETIME })
      created = true
    } catch (e) {
      toast(`${t('Gagal membuat QR', 'Failed to create the QR')} (${(e as Error).message})`, 'error')
    } finally {
      setBusy(false)
      setCreating(false)
      if (!created) setFrozen(null)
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
          <p className="text-sm">{t(`Akun baru dapat ${starter} token, cukup untuk ${Math.floor(starter / cost)} unduhan.`, `New accounts get ${starter} tokens, enough for ${Math.floor(starter / cost)} downloads.`)}</p>
          <button type="button" onClick={claim} disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
            {busy ? t('Mengklaim...', 'Claiming...') : t(`Klaim ${starter} token`, `Claim ${starter} tokens`)}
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
              <span className="text-xs text-slate-500">{t(p.name[0], p.name[1])}, {t(`${p.tokens / cost} unduhan`, `${p.tokens / cost} downloads`)}</span>
            </span>
            <span className="font-medium">Rp{p.price.toLocaleString('id-ID')}</span>
          </label>
        ))}
      </fieldset>

      <button type="button" onClick={pay} disabled={busy} className="w-full rounded-xl bg-teal-700 py-3 font-medium text-white disabled:opacity-40">
        {busy ? t('Memproses...', 'Processing...') : t('Bayar dengan QRIS', 'Pay with QRIS')}
      </button>

      {history.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
          <h2 className="mb-2 font-bold">{t('Riwayat', 'History')}</h2>
          {history.slice(0, 10).map((o) => (
            // Layar sempit: status dan tombol disusun ke bawah selebar kartu
            <div key={o.id} className="flex flex-col gap-2 border-t border-slate-100 py-3 sm:flex-row sm:items-center">
              <div className="sm:mr-auto">
                <p className="font-medium">{o.tokens} token, Rp{o.price.toLocaleString('id-ID')}</p>
                <p className="text-xs text-slate-500">{o.createdAt ? new Date(o.createdAt.toMillis()).toLocaleString(t('id-ID', 'en-US'), { dateStyle: 'medium', timeStyle: 'short' }) : '-'}</p>
                {o.status === 'pending' && <button type="button" onClick={() => show(o.id)} className="mt-1 text-xs font-bold text-teal-700 underline">{t('Lihat QR', 'Show QR')}</button>}
              </div>
              <span className={`self-start rounded-full py-1 text-xs font-medium max-sm:bg-transparent! sm:self-auto sm:px-2.5 ${{ pending: 'bg-amber-50 text-amber-700', paid: 'bg-teal-50 text-teal-800', failed: 'bg-red-50 text-red-600' }[o.status]}`}>{statusText[o.status]}</span>
              {o.status === 'pending' && <button type="button" onClick={() => { show(o.id); checkStatus(o.id) }} className="rounded-lg border-slate-200 py-1.5 text-left text-xs font-medium sm:border sm:px-3 sm:text-center">{t('Periksa status', 'Check status')}</button>}
              <button type="button" onClick={() => setBill(o.id)} className="rounded-lg border-slate-200 py-1.5 text-left text-xs font-medium sm:border sm:px-3 sm:text-center">{t('Struk', 'Receipt')}</button>
            </div>
          ))}
        </section>
      )}

      {celebrate && <Celebration onClose={() => navigate('/dashboard')} />}

      <TokenHistory />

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

      {creating && (
        <Modal title={t('Bayar dengan QRIS', 'Pay with QRIS')} onClose={() => {}}>
          <p role="status" className="py-10 text-center text-sm text-slate-500">{t('Membuat QR...', 'Creating your QR...')}</p>
        </Modal>
      )}

      {open && (
        <Modal title={status === 'pending' ? t('Bayar dengan QRIS', 'Pay with QRIS') : t('Status pembayaran', 'Payment status')} onClose={close}>
          <div className="space-y-3 text-center text-sm">
            {status === 'pending' ? (
              <>
                {qrUrl && left > 0 ? (
                  <>
                    <div className="paper mx-auto w-72 max-w-full overflow-hidden rounded-2xl border-2 border-red-600 bg-white text-slate-900">
                      <div className="flex items-center justify-between bg-red-600 px-4 py-2.5 text-white">
                        <span className="text-2xl font-black italic">QRIS</span>
                        <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 13v3h3" />
                        </svg>
                      </div>
                      <img src={qrUrl} alt="QRIS" className="mx-auto w-full bg-white p-3" />
                      <div className="bg-red-600 py-2 text-white">
                        <p className="text-lg font-bold">Rp{(current?.price ?? packs[picked].price).toLocaleString('id-ID')}</p>
                        <p className="text-[11px]">CV.Enrico</p>
                      </div>
                    </div>
                    <p>{t('Berlaku', 'Expires in')} {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
                    <a href={qrUrl} target="_blank" rel="noreferrer" className="block underline">{t('Buka gambar QR', 'Open QR image')}</a>
                  </>
                ) : (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-700">
                    {left > 0 ? t('QR pesanan ini tidak tersimpan. Buat pesanan baru.', 'This order has no saved QR. Create a new order.') : t('QR sudah kedaluwarsa. Buat pesanan baru.', 'The QR has expired. Create a new order.')}
                  </p>
                )}
                <p role="status" className={note ? 'rounded-lg bg-amber-50 p-3 text-amber-700' : 'sr-only'}>{note}</p>
              </>
            ) : (
              <p role="status" className={`rounded-lg p-4 font-bold ${status === 'paid' ? 'bg-teal-50 text-teal-800' : 'bg-red-50 text-red-600'}`}>
                {status === 'paid' ? t(`Pembayaran berhasil. ${current?.tokens} token masuk ke saldomu.`, `Payment received. ${current?.tokens} tokens added.`) : t('Pembayaran gagal atau kedaluwarsa.', 'Payment failed or expired.')}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              {status === 'pending' && <button type="button" onClick={() => checkStatus(open.id)} disabled={checking} className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-40">{checking ? t('Memeriksa...', 'Checking...') : t('Periksa status', 'Check status')}</button>}
              <button type="button" onClick={close} className="rounded-lg border border-slate-300 px-4 py-2">{t('Tutup', 'Close')}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}