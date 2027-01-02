import { randomUUID } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

// Harga ditentukan di server, browser hanya mengirim nomor paket
const packs = [
  { tokens: 20, price: 10000 },
  { tokens: 50, price: 20000 },
  { tokens: 100, price: 35000 },
]
const reply = (status: number, body: object) => Response.json(body, { status })

export async function POST(request: Request) {
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serviceAccount || !serverKey) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(serviceAccount)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const user = await getAuth().verifyIdToken(idToken).catch(() => null)
    if (!user) return reply(401, { error: 'unauthorized' })

    const { pack } = (await request.json().catch(() => ({}))) as { pack?: number }
    const item = packs[pack ?? -1]
    if (!item) return reply(400, { error: 'pack' })

    const orderId = `tk-${randomUUID()}`
    const order = getFirestore().doc(`orders/${orderId}`)
    await order.set({ uid: user.uid, ...item, status: 'pending', createdAt: FieldValue.serverTimestamp() })

    const base = process.env.MIDTRANS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'
    const res = await fetch(`${base}/v2/charge`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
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
      await order.update({ status: 'failed' })
      return reply(502, { error: 'midtrans', code: data.status_code })
    }
    return reply(200, { orderId, qrUrl })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}