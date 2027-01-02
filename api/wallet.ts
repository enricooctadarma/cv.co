import { createHash } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const STARTER = 100
const reply = (status: number, body: object) => Response.json(body, { status })

export async function POST(request: Request) {
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!idToken) return reply(401, { error: 'unauthorized' })
    const user = await getAuth().verifyIdToken(idToken).catch(() => null)
    if (!user?.email || !user.email_verified) return reply(401, { error: 'unauthorized' })

    const db = getFirestore()
    const wallet = db.doc(`wallets/${user.uid}`)
    // Dicatat per email (di-hash), jadi hapus akun lalu daftar lagi tidak dapat token baru
    const claim = db.doc(`starterClaims/${createHash('sha256').update(user.email.toLowerCase()).digest('hex')}`)

    const claimed = await db.runTransaction(async (tx) => {
      if ((await tx.get(claim)).exists) return false
      tx.create(claim, { at: FieldValue.serverTimestamp() })
      tx.set(wallet, { balance: FieldValue.increment(STARTER), starterClaimed: true }, { merge: true })
      return true
    })
    return claimed ? reply(200, { ok: true }) : reply(409, { error: 'claimed' })
  } catch (e) {
    console.error(e)
    const err = e as { code?: unknown; name?: string }
    return reply(500, { error: 'server', code: err.code ?? err.name })
  }
}