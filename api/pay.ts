import { logError } from './_log.js'
import { getSettings } from './_settings.js'
import { randomUUID } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const reply = (status: number, body: object) => Response.json(body, { status })

export async function POST(request: Request) {
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serviceAccount || !serverKey) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(serviceAccount)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const user = await getAuth().verifyIdToken(idToken, true).catch(() => null)
    if (!user) return reply(401, { error: 'unauthorized' })

    const { pack, check } = (await request.json().catch(() => ({}))) as { pack?: number; check?: string }
    const base = process.env.MIDTRANS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'
    const authorization = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`

    // Periksa status langsung ke Midtrans, cadangan kalau notifikasi tidak sampai
    if (check) {
      if (!/^tk-[\w-]+$/.test(check)) return reply(400, { error: 'order' })
      const db = getFirestore()
      const ref = db.doc(`orders/${check}`)
      if ((await ref.get()).data()?.uid !== user.uid) return reply(404, { error: 'order' })
      const res = await fetch(`${base}/v2/${check}/status`, { headers: { Accept: 'application/json', Authorization: authorization } })
      const s = (await res.json()) as { transaction_status?: string; gross_amount?: string }
      const status = await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data()!
        if (data.status === 'paid') return 'paid'
        if (['settlement', 'capture'].includes(s.transaction_status ?? '') && Number(s.gross_amount) === data.price) {
          tx.update(ref, { status: 'paid', paidAt: FieldValue.serverTimestamp() })
          tx.set(db.doc(`wallets/${data.uid}`), { balance: FieldValue.increment(data.tokens) }, { merge: true })
          tx.create(db.collection('tokenLog').doc(), { uid: data.uid, type: 'purchase', amount: data.tokens, at: FieldValue.serverTimestamp() })
          return 'paid'
        }
        if (['expire', 'cancel', 'deny'].includes(s.transaction_status ?? '')) {
          tx.update(ref, { status: 'failed' })
          return 'failed'
        }
        return 'pending'
      })
      return reply(200, { status })
    }
    const settings = await getSettings()
    // Cek status pembayaran tetap jalan saat perbaikan, hanya pesanan baru yang ditolak
    if (settings.maintenance) return reply(503, { error: 'maintenance' })
    const item = settings.packs[pack ?? -1]
    if (!item) return reply(400, { error: 'pack' })

    // Maksimal 5 QR per 15 menit per akun
    const mine = await getFirestore().collection('orders').where('uid', '==', user.uid).get()
    const recent = mine.docs.filter((d) => Date.now() - (d.data().createdAt?.toMillis() ?? 0) < 15 * 60 * 1000)
    if (recent.length >= 5) return reply(429, { error: 'limit' })

    const orderId = `tk-${randomUUID()}`
    const order = getFirestore().doc(`orders/${orderId}`)
    await order.set({ uid: user.uid, ...item, status: 'pending', createdAt: FieldValue.serverTimestamp() })

    const res = await fetch(`${base}/v2/charge`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authorization,
        'X-Override-Notification': `https://${request.headers.get('host')}/api/midtrans`,
      },
      body: JSON.stringify({
        payment_type: 'qris',
        transaction_details: { order_id: orderId, gross_amount: item.price },
        custom_expiry: { expiry_duration: 15, unit: 'minute' },
      }),
    })
    const data = (await res.json()) as { status_code?: string; status_message?: string; actions?: { name: string; url: string }[] }
    const qrUrl = data.actions?.find((a) => a.name === 'generate-qr-code')?.url
    if (!qrUrl) {
      console.error('Midtrans', data.status_code, data.status_message)
      await logError('pembayaran', `Midtrans ${data.status_code}: ${data.status_message}`, user.uid)
      await order.update({ status: 'failed' })
      return reply(502, { error: 'midtrans', code: data.status_code })
    }
    await order.update({ qrUrl }) // disimpan supaya QR bisa dibuka lagi
    return reply(200, { orderId, qrUrl })
  } catch (e) {
    console.error(e)
    await logError('pembayaran', e)
    return reply(500, { error: 'server' })
  }
}