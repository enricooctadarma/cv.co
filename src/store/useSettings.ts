import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../firebase'

export const defaults = {
  packs: [{ tokens: 20, price: 10000 }, { tokens: 50, price: 20000 }, { tokens: 100, price: 35000 }],
  starter: 100,
  cost: 10,
  aiLimit: 5,
  announcement: '',
  maintenance: false,
}

export function useSettings() {
  const [settings, setSettings] = useState(defaults)
  useEffect(() => onSnapshot(doc(db, 'settings', 'app'), (snap) => setSettings({ ...defaults, ...snap.data() }), console.error), [])
  return settings
}