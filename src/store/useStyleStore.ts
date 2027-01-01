import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Part = 'name' | 'heading' | 'body' | 'letter'
export type Family = 'Helvetica' | 'Times' | 'Courier'
export type Align = 'left' | 'center' | 'right' | 'justify'

// Nilai kosong berarti mengikuti bawaan template
export type TextStyle = {
  font?: Family; size?: number; bold?: boolean; italic?: boolean; underline?: boolean
  upper?: boolean; align?: Align; color?: string; lineHeight?: number
}

type StyleStore = {
  parts: Partial<Record<Part, TextStyle>>
  update: (part: Part, style: TextStyle) => void
  reset: (part: Part) => void
}

export const useStyleStore = create<StyleStore>()(
  persist(
    (set) => ({
      parts: {},
      update: (part, style) => set((s) => ({ parts: { ...s.parts, [part]: { ...s.parts[part], ...style } } })),
      reset: (part) => set((s) => ({ parts: { ...s.parts, [part]: {} } })),
    }),
    { name: 'cv_co_style' },
  ),
)
