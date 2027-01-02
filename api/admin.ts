import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth, type UserRecord } from 'firebase-admin/auth'
import { FieldValue, getFirestore, type DocumentData, type QueryDocumentSnapshot } from 'firebase-admin/firestore'

const reply = (status: number, body: object) => Response.json(body, { status })
const ms = (v: DocumentData[string]) => v?.toMillis?.() ?? 0
// Ubah Timestamp jadi angka supaya bisa dikirim sebagai JSON
const row = (d: QueryDocumentSnapshot) => {
  const x = d.data()
  return { ...x, id: d.id, createdAt: ms(x.createdAt), paidAt: ms(x.paidAt), at: ms(x.at) }
}

export async function POST(request: Request) {
  try {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!key) return reply(500, { error: 'no-key' })
    if (!getApps().length) initializeApp({ credential: cert(JSON.parse(key)) })
    const auth = getAuth()
    const db = getFirestore()

    // Dicek di setiap permintaan
    const idToken = request.headers.get('authorization')?.replace('Bearer ', '') ?? ''
    const admin = await auth.verifyIdToken(idToken, true).catch(() => null)
    const admins = (process.env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map((e) => e.trim())
    if (!admin?.email || !admin.email_verified || !admins.includes(admin.email.toLowerCase())) return reply(403, { error: 'forbidden' })

    const { action, uid, from = 0, to = Date.now() } = (await request.json()) as { action: string; uid?: string; from?: number; to?: number }

    const allUsers = async () => {
      const users: UserRecord[] = []
      let page: string | undefined
      do {
        const result = await auth.listUsers(1000, page)
        users.push(...result.users)
        page = result.pageToken
      } while (page)
      return users
    }
    const between = async (name: string, field: string) =>
      (await db.collection(name).where(field, '>=', new Date(from)).where(field, '<=', new Date(to)).get()).docs.map(row) as DocumentData[]

    if (action === 'summary') {
      const [users, orders, paid, logs, ai] = await Promise.all([
        allUsers(), between('orders', 'createdAt'), between('orders', 'paidAt'), between('tokenLog', 'at'), db.collection('aiUsage').get(),
      ])
      const joined = users.map((u) => Date.parse(u.metadata.creationTime)).filter((at) => at >= from && at <= to)
      const downloads = logs.filter((l) => l.type === 'download')
      const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
      const emails = new Map(users.map((u) => [u.uid, u.email]))
      const withEmail = (list: DocumentData[]) => list.sort((a, b) => b.createdAt - a.createdAt).slice(0, 10).map((o) => ({ ...o, email: emails.get(o.uid) ?? '-' }))
      return reply(200, {
        totalUsers: users.length,
        newUsers: joined.length,
        revenue: paid.reduce((sum, o) => sum + o.price, 0),
        downloads: downloads.length,
        tokensUsed: downloads.reduce((sum, l) => sum - l.amount, 0),
        aiToday: ai.docs.reduce((sum, d) => sum + (d.data().day === today ? d.data().count : 0), 0),
        joined,
        paid: paid.map((o) => ({ at: o.paidAt, price: o.price })),
        recent: withEmail(orders),
        problems: withEmail(orders.filter((o) => o.status !== 'paid')),
      })
    }

    if (action === 'users') {
      const users = await allUsers()
      const refs = users.flatMap((u) => [db.doc(`wallets/${u.uid}`), db.doc(`users/${u.uid}/profile/info`)])
      const docs: DocumentData[] = []
      for (let i = 0; i < refs.length; i += 500) docs.push(...await db.getAll(...refs.slice(i, i + 500)))
      return reply(200, {
        users: users.map((u, i) => ({
          uid: u.uid, email: u.email ?? '-', disabled: u.disabled,
          name: docs[i * 2 + 1].data()?.name ?? u.displayName ?? '-',
          role: docs[i * 2 + 1].data()?.role ?? '-',
          balance: docs[i * 2].data()?.balance ?? 0,
          created: Date.parse(u.metadata.creationTime),
          lastLogin: Date.parse(u.metadata.lastSignInTime) || 0,
        })),
      })
    }

    if (!uid) return reply(400, { error: 'uid' })

    // Isi CV dan surat sengaja tidak pernah dibaca
    if (action === 'detail') {
      const mine = async (name: string) => (await db.collection(name).where('uid', '==', uid).get()).docs.map(row) as DocumentData[]
      const [tokens, orders] = await Promise.all([mine('tokenLog'), mine('orders')])
      return reply(200, { tokens: tokens.sort((a, b) => b.at - a.at), orders: orders.sort((a, b) => b.createdAt - a.createdAt) })
    }

    if (!['block', 'unblock', 'delete'].includes(action)) return reply(400, { error: 'action' })
    if (uid === admin.uid) return reply(400, { error: 'self' })
    const before = await auth.getUser(uid)
    const log = db.collection('adminLog').doc()
    await log.set({ admin: admin.email, action, target: before.email ?? uid, before: before.disabled ? 'blocked' : 'active', at: FieldValue.serverTimestamp() })
    if (action === 'delete') {
      await db.recursiveDelete(db.doc(`users/${uid}`))
      await db.doc(`wallets/${uid}`).delete()
      await auth.deleteUser(uid)
    } else {
      await auth.updateUser(uid, { disabled: action === 'block' })
      if (action === 'block') await auth.revokeRefreshTokens(uid)
    }
    await log.update({ after: action === 'delete' ? 'deleted' : action === 'block' ? 'blocked' : 'active' })
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'server' })
  }
}