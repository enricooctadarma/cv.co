import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CvData } from '../types/cv'

export const emptyData: CvData = {
  photo: '', fullName: '', headline: '', email: '', phone: '',
  address: '', province: '', postalCode: '', linkedin: '', website: '',
  summary: '', experiences: [], educations: [], projects: [],
  certificates: [], skills: [], languages: '',
}

type CvStore = { data: CvData; setData: (data: CvData) => void }

const withId = <T extends { id?: string }>(list: T[]) =>
  list.map((item) => ({ ...item, id: item.id ?? crypto.randomUUID() }))

export const useCvStore = create<CvStore>()(
  persist(
    (set) => ({ data: emptyData, setData: (data) => set({ data }) }),
    {
      name: 'cv_co',
      merge: (persisted, current) => {
        const data = { ...emptyData, ...(persisted as Partial<CvStore> | undefined)?.data }
        return {
          ...current,
          data: { ...data, experiences: withId(data.experiences), educations: withId(data.educations) },
        }
      },
    },
  ),
)