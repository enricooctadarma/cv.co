import { FieldValue, getFirestore } from 'firebase-admin/firestore'

// Catat error untuk panel admin. Gagal mencatat tidak boleh menjatuhkan request.
export async function logError(type: 'pembayaran' | 'unduhan' | 'ai', error: unknown, uid = '') {
  try {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 500)
    await getFirestore().collection('errors').add({ type, message, uid, resolved: false, createdAt: FieldValue.serverTimestamp() })
  } catch (e) {
    console.error(e)
  }
}