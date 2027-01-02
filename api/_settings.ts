import { getFirestore } from 'firebase-admin/firestore'

export const defaults = {
  packs: [{ tokens: 20, price: 10000 }, { tokens: 50, price: 20000 }, { tokens: 100, price: 35000 }],
  starter: 100,
  cost: 10,
  aiLimit: 5,
  announcement: '',
  maintenance: false,
}

export const getSettings = async (): Promise<typeof defaults> => ({ ...defaults, ...(await getFirestore().doc('settings/app').get()).data() })