import { logError } from './_log.js'
import { createHash } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

type Notice = Partial<Record<'order_id' | 'status_code' | 'gross_amount' | 'signature_key' | 'transaction_status', string>>

// Dipanggil Midtrans saat status pembayaran berubah
export async function POST(request: Request) {
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serviceAccount || !serverKey) return new Response('no-key', { status: 500 })

    const n = (await request.json().catch(() => ({}))) as Notice
    const signature = createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey}`).digest('hex')
    if (!n.order_id || n.signature_key !== signature) return new Response('invalid', { status: 403 })
    if (!/^tk-[\w-]+$/.test(n.order_id)) return new Response('ok')

    // Signature tidak mencakup transaction_status, jadi notifikasi lama bisa diubah lalu dikirim ulang.
    // Status yang dipakai hanya jawaban langsung dari Midtrans.
    const base = process.env.MIDTRANS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'
    const res = await fetch(`${base}/v2/${n.order_id}/status`, {
      headers: { Accept: 'application/json', Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}` },
    })
    if (!res.ok) return new Response('retry', { status: 502 })
    const s = (await res.json()) as Notice

    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(serviceAccount)) })
    const db = getFirestore()
    const order = db.doc(`orders/${n.order_id}`)
    const paid = s.transaction_status === 'settlement' || s.transaction_status === 'capture'
    const failed = ['expire', 'cancel', 'deny'].includes(s.transaction_status ?? '')

    await db.runTransaction(async (tx) => {
      const data = (await tx.get(order)).data()
      // Notifikasi bisa dikirim lebih dari sekali: token hanya ditambah satu kali
      if (!data || data.status === 'paid') return
      if (paid && Number(s.gross_amount) === data.price) {
        tx.update(order, { status: 'paid', paidAt: FieldValue.serverTimestamp() })
        tx.set(db.doc(`wallets/${data.uid}`), { balance: FieldValue.increment(data.tokens) }, { merge: true })
        tx.create(db.collection('tokenLog').doc(), { uid: data.uid, type: 'purchase', amount: data.tokens, at: FieldValue.serverTimestamp() })
      } else if (failed) tx.update(order, { status: 'failed' })
    })
    return new Response('ok')
  } catch (e) {
    console.error(e)
    await logError('pembayaran', e)
    return new Response('error', { status: 500 })
  }
}