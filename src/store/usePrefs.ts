import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Template } from '../pdf/CvDocument'

export const papers = {
  A4: 'A4',
  Letter: 'LETTER',
  Legal: 'LEGAL',
  F4: [595.28, 935.43] as [number, number],
} as const
export type Paper = keyof typeof papers
export type Lang = 'id' | 'en'

type Prefs = { paper: Paper; template: Template; lang: Lang; set: (p: Partial<Prefs>) => void }

export const usePrefs = create<Prefs>()(
  persist((set) => ({ paper: 'A4', template: 'modern', lang: 'id', set: (p) => set(p) }), { name: 'cv_co_prefs' }),
)