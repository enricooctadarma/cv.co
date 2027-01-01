import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CvData } from '../types/cv'

export const emptyData: CvData = {
  photo: '', fullName: '', headline: '', email: '', phone: '', address: '', province: '',
  postalCode: '', linkedin: '', website: '', summary: '', bullet: 'dot', tools: '',
  experiences: [], educations: [], projects: [], certificates: [], languages: [],
  skills: [], softSkills: [],
}

type CvStore = { data: CvData; setData: (data: CvData) => void }

export const useCvStore = create<CvStore>()(
  persist(
    (set) => ({ data: emptyData, setData: (data) => set({ data }) }),
    {
      name: 'cv_co',
      merge: (persisted, current) => {
        const data = { ...emptyData, ...(persisted as Partial<CvStore> | undefined)?.data }
        const old = data.languages as unknown
        if (typeof old === 'string') {
          data.languages = old.split(',').filter((n) => n.trim())
            .map((n) => ({ id: crypto.randomUUID(), name: n.trim(), level: '' }))
        }
        return { ...current, data }
      },
    },
  ),
)