import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const reply = (status: number, body: object) => Response.json(body, { status })

// Hapus akun dari server, jadi user tidak perlu login ulang lewat popup Google.
// Saldo dan catatan klaim starter sengaja tidak dihapus.
export async function DELETE(request: Request) {
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })

    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const user = await getAuth().verifyIdToken(idToken, true).catch(() => null)
    if (!user) return reply(401, { error: 'unauthorized' })

    const db = getFirestore()
    await db.recursiveDelete(db.doc(`users/${user.uid}`))
    await getAuth().deleteUser(user.uid)
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}