import { createHash } from 'node:crypto'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, type DocumentData } from 'firebase-admin/firestore'

const reply = (status: number, body: object) => Response.json(body, { status })
const ms = (v: DocumentData[string]) => v?.toMillis?.() ?? 0

type Item = { id: string; type: 'welcome' | 'starter' | 'adjust' | 'paid' | 'pending' | 'failed' | 'reply'; at: number; tokens?: number; price?: number; text?: string }

async function currentUser(request: Request) {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!key) throw new Error('no-key')
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })
  const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
  return getAuth().verifyIdToken(idToken, true).catch(() => null)
}

// Notifikasi disusun dari data yang sudah ada, jadi tidak perlu dicatat terpisah
async function collect(uid: string) {
  const db = getFirestore()
  const mine = async (name: string) => (await db.collection(name).where('uid', '==', uid).get()).docs
  const [account, tokens, orders, reports] = await Promise.all([getAuth().getUser(uid), mine('tokenLog'), mine('orders'), mine('reports')])
  const items: Item[] = [{ id: 'welcome', type: 'welcome', at: Date.parse(account.metadata.creationTime) }]

  for (const d of tokens) {
    const x = d.data()
    if (x.type === 'starter') items.push({ id: d.id, type: 'starter', at: ms(x.at), tokens: x.amount })
    if (x.type === 'admin') items.push({ id: d.id, type: 'adjust', at: ms(x.at), tokens: x.amount, text: x.reason })
  }
  for (const d of orders) {
    const x = d.data()
    if (!['paid', 'pending', 'failed'].includes(x.status)) continue
    // Status ikut di id, jadi perubahan status muncul sebagai notifikasi baru
    items.push({ id: `${d.id}-${x.status}`, type: x.status, at: ms(x.paidAt) || ms(x.createdAt), tokens: x.tokens, price: x.price })
  }
  for (const d of reports) {
    const x = d.data()
    if (x.reply) items.push({ id: `${d.id}-${createHash('sha1').update(x.reply).digest('hex').slice(0, 8)}`, type: 'reply', at: ms(x.createdAt), text: x.reply })
  }
  return items
}

export async function GET(request: Request) {
  try {
    const user = await currentUser(request)
    if (!user) return reply(401, { error: 'unauthorized' })
    const seen: string[] = (await getFirestore().doc(`notifSeen/${user.uid}`).get()).data()?.ids ?? []
    const items = (await collect(user.uid))
      .map((i) => ({ ...i, unread: !seen.includes(i.id) }))
      // Yang belum dibaca didahulukan supaya tidak terpotong
      .sort((a, b) => Number(b.unread) - Number(a.unread) || b.at - a.at)
      .slice(0, 30)
    return reply(200, { items })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}

// Tandai semua sudah dibaca
export async function PATCH(request: Request) {
  try {
    const user = await currentUser(request)
    if (!user) return reply(401, { error: 'unauthorized' })
    const ids = (await collect(user.uid)).map((i) => i.id)
    await getFirestore().doc(`notifSeen/${user.uid}`).set({ ids })
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}