import { logError } from './_log.js'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const categories = ['pembayaran', 'unduhan', 'akun', 'lainnya']
const reply = (status: number, body: object) => Response.json(body, { status })

export async function POST(request: Request) {
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })
    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const user = await getAuth().verifyIdToken(idToken, true).catch(() => null)
    if (!user) return reply(401, { error: 'unauthorized' })

    const body = (await request.json().catch(() => ({}))) as { category?: string; message?: string; orderId?: string; downloadError?: string }
    if (body.downloadError) {
      await logError('unduhan', String(body.downloadError), user.uid)
      return reply(200, { ok: true })
    }
    const message = String(body.message ?? '').trim().slice(0, 1000)
    if (!categories.includes(body.category ?? '') || message.length < 10) return reply(400, { error: 'input' })

    // Maksimal 5 laporan per 24 jam
    const db = getFirestore()
    const mine = await db.collection('reports').where('uid', '==', user.uid).get()
    if (mine.docs.filter((d) => Date.now() - (d.data().createdAt?.toMillis() ?? 0) < 864e5).length >= 5) return reply(429, { error: 'limit' })

    await db.collection('reports').add({
      uid: user.uid, email: user.email ?? '-', category: body.category, message,
      orderId: String(body.orderId ?? '').trim().slice(0, 60), status: 'baru', note: '', createdAt: FieldValue.serverTimestamp(),
    })
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}