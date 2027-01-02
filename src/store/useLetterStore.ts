import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const emptyLetter = {
  company: '', position: '', source: '', city: '', attachments: 'CV', body: '', signature: '',
  senderName: '', senderEmail: '', senderPhone: '', senderAddress: '',
}
export type LetterInfo = typeof emptyLetter

type LetterStore = { info: LetterInfo; update: (part: Partial<LetterInfo>) => void }

export const useLetterStore = create<LetterStore>()(
  persist(
    (set) => ({
      info: emptyLetter,
      update: (part) => set((state) => ({ info: { ...state.info, ...part } })),
    }),
    { name: 'cv_co_letter' },
  ),
)