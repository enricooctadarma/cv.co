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
      // Maksimal 20 catatan per akun, supaya tidak bisa dipakai membanjiri database
      const logged = await getFirestore().collection('errors').where('uid', '==', user.uid).limit(20).get()
      if (logged.size < 20) await logError('unduhan', String(body.downloadError).slice(0, 500), user.uid)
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

async function currentUser(request: Request) {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!key) throw new Error('no-key')
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })
  const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
  return getAuth().verifyIdToken(idToken, true).catch(() => null)
}

// Laporan milik user beserta balasan admin. Catatan internal tidak dikirim.
export async function GET(request: Request) {
  try {
    const user = await currentUser(request)
    if (!user) return reply(401, { error: 'unauthorized' })
    const snap = await getFirestore().collection('reports').where('uid', '==', user.uid).get()
    const items = snap.docs.map((d) => {
      const x = d.data()
      return { id: d.id, category: x.category, message: x.message, status: x.status, reply: x.reply ?? '', unread: !!x.unread, createdAt: x.createdAt?.toMillis() ?? 0 }
    }).sort((a, b) => b.createdAt - a.createdAt).slice(0, 20)
    return reply(200, { items })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}

// Tandai semua balasan sudah dibaca
export async function PATCH(request: Request) {
  try {
    const user = await currentUser(request)
    if (!user) return reply(401, { error: 'unauthorized' })
    const snap = await getFirestore().collection('reports').where('uid', '==', user.uid).get()
    await Promise.all(snap.docs.filter((d) => d.data().unread).map((d) => d.ref.update({ unread: false })))
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}