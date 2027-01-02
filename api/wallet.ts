import { logError } from './_log.js'
import { getSettings } from './_settings.js'
import { createHash } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const reply = (status: number, body: object) => Response.json(body, { status })

// Tanpa body: klaim token starter. { check }: cek hak klaim. { doc }: potong token untuk unduhan.
export async function POST(request: Request) {
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!idToken) return reply(401, { error: 'unauthorized' })
    const user = await getAuth().verifyIdToken(idToken, true).catch(() => null)
    if (!user?.email || !user.email_verified) return reply(401, { error: 'unauthorized' })

    const db = getFirestore()
    const settings = await getSettings()
    if (settings.maintenance) return reply(503, { error: 'maintenance' })
    const STARTER = settings.starter
    const COST = settings.cost
    const wallet = db.doc(`wallets/${user.uid}`)
    const body = (await request.json().catch(() => ({}))) as { doc?: string; check?: boolean }

    if (body.doc) {
      const paid = await db.runTransaction(async (tx) => {
        const balance = (await tx.get(wallet)).data()?.balance ?? 0
        if (balance < COST) return false
        tx.update(wallet, { balance: balance - COST })
        tx.create(db.collection('tokenLog').doc(), { uid: user.uid, type: 'download', amount: -COST, at: FieldValue.serverTimestamp() })
        return true
      })
      return paid ? reply(200, { ok: true }) : reply(402, { error: 'balance' })
    }

    // Dicatat per email (di-hash), jadi hapus akun lalu daftar lagi tidak dapat token baru
    const claim = db.doc(`starterClaims/${createHash('sha256').update(user.email.toLowerCase()).digest('hex')}`)
    // Tandai di dompet supaya tombol klaim tidak ditawarkan lagi
    const markClaimed = () => wallet.set({ starterClaimed: true }, { merge: true })
    if (body.check) {
      const used = (await claim.get()).exists
      if (used) await markClaimed()
      return reply(200, { eligible: !used })
    }

    const claimed = await db.runTransaction(async (tx) => {
      if ((await tx.get(claim)).exists) return false
      tx.create(claim, { at: FieldValue.serverTimestamp() })
      tx.set(wallet, { balance: FieldValue.increment(STARTER), starterClaimed: true }, { merge: true })
      tx.create(db.collection('tokenLog').doc(), { uid: user.uid, type: 'starter', amount: STARTER, at: FieldValue.serverTimestamp() })
      return true
    })
    if (claimed) return reply(200, { ok: true })
    await markClaimed()
    return reply(409, { error: 'claimed' })
  } catch (e) {
    console.error(e)
    await logError('unduhan', e)
    return reply(500, { error: 'server' })
  }
}