import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { toast } from '../components/Feedback'
import { auth, db } from '../firebase'
import { useT } from '../i18n'

const packs = [
  { name: 'Hemat', tokens: 20, price: 10000 },
  { name: 'Populer', tokens: 50, price: 20000 },
  { name: 'Puas', tokens: 100, price: 35000 },
]

type Wallet = { balance: number; starterClaimed: boolean }

export default function TopUpPage() {
  const t = useT()
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState(1)

  useEffect(() => onSnapshot(
    doc(db, 'wallets', auth.currentUser!.uid),
    (snap) => setWallet({ balance: 0, starterClaimed: false, ...snap.data() }),
    () => setFailed(true),
  ), [])

  const claim = async () => {
    setBusy(true)
    try {
      const res = await fetch('/api/wallet', { method: 'POST', headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}` } })
      if (res.ok) toast(t('10 token masuk ke saldomu', '10 tokens added'))
      else if (res.status === 409) toast(t('Token starter untuk email ini sudah pernah diklaim', 'This email already claimed the starter tokens'), 'error')
      else throw new Error(`${res.status} ${(await res.text()).slice(0, 150)}`)
    } catch (e) {
      alert(String(e))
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
          <p className="text-sm">{t('Akun baru dapat 10 token, cukup untuk 1 CV atau 1 surat lamaran.', 'New accounts get 10 tokens, enough for 1 CV or 1 cover letter.')}</p>
          <button type="button" onClick={claim} disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
            {busy ? t('Mengklaim...', 'Claiming...') : t('Klaim 10 token', 'Claim 10 tokens')}
          </button>
        </div>
      )}

      <fieldset className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <legend className="sr-only">{t('Pilih paket', 'Choose a pack')}</legend>
        {packs.map((p, i) => (
          <label key={p.name} className={`flex cursor-pointer items-center gap-3 p-4 ${picked === i ? 'bg-teal-50 text-slate-900' : ''}`}>
            <input type="radio" name="pack" checked={picked === i} onChange={() => setPicked(i)} className="accent-teal-700" />
            <span className="flex-1">
              <span className="block font-bold">{p.tokens} token</span>
              <span className="text-xs text-slate-500">{p.name}, {t(`${p.tokens / 10} unduhan`, `${p.tokens / 10} downloads`)}</span>
            </span>
            <span className="font-medium">Rp{p.price.toLocaleString('id-ID')}</span>
          </label>
        ))}
      </fieldset>

      <button type="button" disabled className="w-full rounded-xl bg-teal-700 py-3 font-medium text-white disabled:opacity-40">
        {t('Bayar dengan QRIS (segera aktif)', 'Pay with QRIS (coming soon)')}
      </button>
    </div>
  )
}