import { getSettings } from './_settings.js'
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

    const body = (await request.json()) as { reply?: string; action: string; uid?: string; from?: number; to?: number; email?: string; amount?: number; reason?: string; orderId?: string; reportId?: string; status?: string; note?: string; errorId?: string; settings?: Awaited<ReturnType<typeof getSettings>> }
    const { action, uid, from = 0, to = Date.now() } = body
    if (action === 'me') return reply(200, { admin: true })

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
    // Akun admin tidak ikut di daftar dan hitungan pengguna
    const members = async () => (await allUsers()).filter((u) => !admins.includes((u.email ?? '').toLowerCase()))
    const between = async (name: string, field: string) =>
      (await db.collection(name).where(field, '>=', new Date(from)).where(field, '<=', new Date(to)).get()).docs.map(row) as DocumentData[]

    if (action === 'summary') {
      const [users, orders, paid, logs, ai] = await Promise.all([
        members(), between('orders', 'createdAt'), between('orders', 'paidAt'), between('tokenLog', 'at'), db.collection('aiUsage').get(),
      ])
      const joined = users.map((u) => Date.parse(u.metadata.creationTime)).filter((at) => at >= from && at <= to)
      const downloads = logs.filter((l) => l.type === 'download')
      const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
      const emails = new Map((await allUsers()).map((u) => [u.uid, u.email]))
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
        openReports: (await db.collection('reports').where('status', '!=', 'selesai').count().get()).data().count,
        recent: withEmail(orders),
        problems: withEmail(orders.filter((o) => o.status !== 'paid')),
      })
    }

    if (action === 'users') {
      const users = await members()
      const refs = users.flatMap((u) => [db.doc(`wallets/${u.uid}`), db.doc(`users/${u.uid}/profile/info`)])
      const docs: DocumentData[] = []
      for (let i = 0; i < refs.length; i += 500) docs.push(...await db.getAll(...refs.slice(i, i + 500)))
      return reply(200, {
        users: users.map((u, i) => ({
          uid: u.uid, email: u.email ?? '-', disabled: u.disabled,
          name: String(docs[i * 2 + 1].data()?.name ?? u.displayName ?? '-'),
          role: String(docs[i * 2 + 1].data()?.role ?? '-'),
          balance: docs[i * 2].data()?.balance ?? 0,
          created: Date.parse(u.metadata.creationTime),
          lastLogin: Date.parse(u.metadata.lastSignInTime) || 0,
        })),
      })
    }

    const addLog = (what: string, target: string, before: unknown, after: unknown, reason = '') =>
      db.collection('adminLog').add({ admin: admin.email, action: what, target, before, after, reason, at: FieldValue.serverTimestamp() })
    const emailMap = async () => new Map((await allUsers()).map((u) => [u.uid, u.email]))

    if (action === 'tokens' || action === 'orders') {
      const [list, emails] = await Promise.all([
        action === 'tokens' ? between('tokenLog', 'at') : between('orders', 'createdAt'),
        emailMap(),
      ])
      list.sort((a, b) => (b.at || b.createdAt) - (a.at || a.createdAt))
      return reply(200, { items: list.map((x) => ({ ...x, email: emails.get(x.uid) ?? '(akun dihapus)' })) })
    }

    if (action === 'reports') {
      const snap = await db.collection('reports').orderBy('createdAt', 'desc').limit(200).get()
      return reply(200, { items: snap.docs.map(row) })
    }

    if (action === 'report') {
      const status = String(body.status)
      if (!['baru', 'diproses', 'selesai'].includes(status) || !/^[\w-]+$/.test(body.reportId ?? '')) return reply(400, { error: 'input' })
      const ref = db.doc(`reports/${body.reportId}`)
      const before = (await ref.get()).data()
      if (!before) return reply(404, { error: 'report' })
      const answer = String(body.reply ?? '').trim().slice(0, 1000)
      await ref.update({
        status, note: String(body.note ?? '').slice(0, 1000), reply: answer,
        // Balasan baru atau yang diubah muncul lagi sebagai notifikasi
        ...(answer !== (before.reply ?? '') && { unread: !!answer }),
      })
      await addLog('report', body.reportId!, before.status, status)
      return reply(200, { ok: true })
    }

    if (action === 'settings') {
      const next = body.settings
      const int = (v: unknown, min: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= 10_000_000
      const valid = next && next.packs?.length === 3 && next.packs.every((p) => int(p.tokens, 1) && int(p.price, 1000))
        && int(next.starter, 0) && int(next.cost, 1) && int(next.aiLimit, 0)
        && typeof next.announcement === 'string' && typeof next.maintenance === 'boolean'
      if (!valid) return reply(400, { error: 'input' })
      const before = await getSettings()
      const clean = {
        packs: next.packs.map((p) => ({ tokens: p.tokens, price: p.price })), starter: next.starter, cost: next.cost,
        aiLimit: next.aiLimit, announcement: next.announcement.slice(0, 300), maintenance: next.maintenance,
      }
      await db.doc('settings/app').set(clean)
      await addLog('settings', 'app', JSON.stringify(before), JSON.stringify(clean))
      return reply(200, { ok: true })
    }

    if (action === 'errors') {
      const snap = await db.collection('errors').orderBy('createdAt', 'desc').limit(200).get()
      return reply(200, { items: snap.docs.map(row) })
    }

    if (action === 'resolve') {
      if (!/^[\w-]+$/.test(body.errorId ?? '')) return reply(400, { error: 'input' })
      await db.doc(`errors/${body.errorId}`).update({ resolved: true })
      await addLog('resolve', body.errorId!, 'terbuka', 'beres')
      return reply(200, { ok: true })
    }

    if (action === 'logs') {
      const snap = await db.collection('adminLog').orderBy('at', 'desc').limit(200).get()
      return reply(200, { items: snap.docs.map(row) })
    }

    if (action === 'adjust') {
      const amount = Number(body.amount)
      const reason = String(body.reason ?? '').trim()
      if (!Number.isInteger(amount) || !amount || Math.abs(amount) > 10000 || !reason) return reply(400, { error: 'input' })
      const target = await auth.getUserByEmail(String(body.email ?? '').trim()).catch(() => null)
      if (!target) return reply(404, { error: 'user' })
      const wallet = db.doc(`wallets/${target.uid}`)
      const ok = await db.runTransaction(async (tx) => {
        const balance = (await tx.get(wallet)).data()?.balance ?? 0
        if (balance + amount < 0) return false
        tx.set(wallet, { balance: balance + amount }, { merge: true })
        tx.create(db.collection('tokenLog').doc(), { uid: target.uid, type: 'admin', amount, reason, at: FieldValue.serverTimestamp() })
        tx.create(db.collection('adminLog').doc(), { admin: admin.email, action: 'adjust', target: target.email, before: balance, after: balance + amount, reason, at: FieldValue.serverTimestamp() })
        return true
      })
      return ok ? reply(200, { ok: true }) : reply(400, { error: 'minus' })
    }

    // Status hanya bisa berubah sesuai jawaban Midtrans, tidak bisa diisi manual
    if (action === 'recheck') {
      const orderId = String(body.orderId ?? '')
      const serverKey = process.env.MIDTRANS_SERVER_KEY
      if (!serverKey || !/^tk-[\w-]+$/.test(orderId)) return reply(400, { error: 'input' })
      const base = process.env.MIDTRANS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'
      const res = await fetch(`${base}/v2/${orderId}/status`, { headers: { Accept: 'application/json', Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}` } })
      const midtrans = (await res.json()) as { transaction_status?: string; gross_amount?: string }
      const order = db.doc(`orders/${orderId}`)
      const result = await db.runTransaction(async (tx) => {
        const data = (await tx.get(order)).data()
        if (!data) return null
        const before = data.status as string
        if (before !== 'paid' && ['settlement', 'capture'].includes(midtrans.transaction_status ?? '') && Number(midtrans.gross_amount) === data.price) {
          tx.update(order, { status: 'paid', paidAt: FieldValue.serverTimestamp() })
          tx.set(db.doc(`wallets/${data.uid}`), { balance: FieldValue.increment(data.tokens) }, { merge: true })
          tx.create(db.collection('tokenLog').doc(), { uid: data.uid, type: 'purchase', amount: data.tokens, at: FieldValue.serverTimestamp() })
          return { before, after: 'paid' }
        }
        if (before === 'pending' && ['expire', 'cancel', 'deny'].includes(midtrans.transaction_status ?? '')) {
          tx.update(order, { status: 'failed' })
          return { before, after: 'failed' }
        }
        return { before, after: before }
      })
      if (!result) return reply(404, { error: 'order' })
      await addLog('recheck', orderId, result.before, result.after)
      return reply(200, { status: result.after })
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
      await db.doc(`aiUsage/${uid}`).delete()
      // Riwayat token ikut dihapus; pesanan disimpan sebagai bukti pembayaran
      const history = await db.collection('tokenLog').where('uid', '==', uid).get()
      const reports = await db.collection('reports').where('uid', '==', uid).get()
      const writer = db.bulkWriter()
      reports.docs.forEach((d) => writer.delete(d.ref))
      history.docs.forEach((d) => writer.delete(d.ref))
      await writer.close()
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