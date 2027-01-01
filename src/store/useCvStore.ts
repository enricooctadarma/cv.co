import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CvData } from '../types/cv'

export const emptyData: CvData = {
  photo: '', fullName: '', headline: '', email: '', phone: '', address: '', province: '',
  postalCode: '', linkedin: '', website: '', summary: '', bullet: 'dot', tools: '',
  experiences: [], educations: [], projects: [], certificates: [], languages: [],
  skills: [], softSkills: [],
}

// Dibatasi karena semua CV disimpan dalam satu dokumen Firestore (maksimal 1 MB)
export const maxCv = 5

export type SavedCv = { id: string; name: string; data: CvData }
// `data` adalah CV yang sedang dibuka, `others` adalah CV lainnya
type CvState = { id: string; name: string; data: CvData; others: SavedCv[] }
export const emptyCvState: CvState = { id: 'utama', name: 'CV 1', data: emptyData, others: [] }

type CvStore = CvState & {
  setData: (data: CvData) => void
  add: (name: string, copy: boolean) => void
  open: (id: string) => void
  rename: (name: string) => void
  remove: () => void
}

export const useCvStore = create<CvStore>()(
  persist(
    (set) => ({
      ...emptyCvState,
      setData: (data) => set({ data }),
      add: (name, copy) => set((s) => (s.others.length + 1 >= maxCv ? s : {
        id: crypto.randomUUID(), name, data: copy ? s.data : emptyData,
        others: [...s.others, { id: s.id, name: s.name, data: s.data }],
      })),
      open: (id) => set((s) => {
        const next = s.others.find((c) => c.id === id)
        if (!next) return s
        return {
          id: next.id, name: next.name, data: { ...emptyData, ...next.data },
          others: [...s.others.filter((c) => c.id !== id), { id: s.id, name: s.name, data: s.data }],
        }
      }),
      rename: (name) => set({ name }),
      remove: () => set((s) => {
        const [next, ...others] = s.others
        return next ? { id: next.id, name: next.name, data: { ...emptyData, ...next.data }, others } : s
      }),
    }),
    {
      name: 'cv_co',
      merge: (persisted, current) => {
        const saved = persisted as Partial<CvState> | undefined
        const data = { ...emptyData, ...saved?.data }
        const old = data.languages as unknown
        if (typeof old === 'string') {
          data.languages = old.split(',').filter((n) => n.trim())
            .map((n) => ({ id: crypto.randomUUID(), name: n.trim(), level: '' }))
        }
        return { ...current, ...saved, data }
      },
    },
  ),
)