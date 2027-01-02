import { logError } from './_log.js'
import { getSettings } from './_settings.js'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
// @ts-ignore dibuat saat npm install dan npm run build
import { renderPdf } from '../server-dist/pdf.js'

const reply = (status: number, body: object) => Response.json(body, { status })

// { mode: 'preview' } gratis dan ber-watermark. { mode: 'download' } memotong token.
export async function POST(request: Request) {
  let uid = ''
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const user = await getAuth().verifyIdToken(idToken, true).catch(() => null)
    if (!user?.email || !user.email_verified) return reply(401, { error: 'unauthorized' })
    uid = user.uid

    const settings = await getSettings()
    if (settings.maintenance) return reply(503, { error: 'maintenance' })

    const body = (await request.json().catch(() => null)) as { mode?: string } | null
    if (!body) return reply(400, { error: 'input' })
    const download = body.mode === 'download'

    const db = getFirestore()
    const wallet = db.doc(`wallets/${uid}`)
    const enough = async () => ((await wallet.get()).data()?.balance ?? 0) >= settings.cost
    if (download && !(await enough())) return reply(402, { error: 'balance' })

    // PDF dibuat dulu, jadi kalau gagal token tidak terpotong
    const pdf = await renderPdf(body, !download)

    if (download) {
      const paid = await db.runTransaction(async (tx) => {
        const balance = (await tx.get(wallet)).data()?.balance ?? 0
        if (balance < settings.cost) return false
        tx.update(wallet, { balance: balance - settings.cost })
        tx.create(db.collection('tokenLog').doc(), { uid, type: 'download', amount: -settings.cost, at: FieldValue.serverTimestamp() })
        return true
      })
      if (!paid) return reply(402, { error: 'balance' })
    }

    return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error(e)
    await logError('unduhan', e, uid)
    return reply(500, { error: 'server' })
  }
}