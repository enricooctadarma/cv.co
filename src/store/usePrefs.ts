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
export type Line = 'solid' | 'thick' | 'double' | 'dashed' | 'dotted' | 'none'
export type Part = 'name' | 'heading' | 'subtitle' | 'body'
export type TextStyle = { font: string; size: number; bold: boolean; italic: boolean; upper: boolean; color: string }

const base = { font: 'arimo', size: 9.5, bold: false, italic: false, upper: false, color: '#000000' }
export const defaultStyles: Record<Part, TextStyle> = {
  name: { ...base, font: 'tinos', size: 21, bold: true, upper: true },
  heading: { ...base, font: 'tinos', size: 12, bold: true, upper: true },
  subtitle: { ...base, bold: true },
  body: base,
}

export type Target = 'modern' | 'ats' | 'letter'
// Kosong atau 0 berarti memakai bawaan template
export type Simple = { font: string; size: number; color: string }
const plainStyle: Simple = { font: '', size: 0, color: '' }
export const defaultSimple: Record<Target, Simple> = { modern: plainStyle, ats: plainStyle, letter: plainStyle }

type Prefs = {
  theme: 'light' | 'dark'
  cvLang: Lang; simple: Record<Target, Simple>
  paper: Paper; template: Template; lang: Lang; line: Line
  styles: Record<Part, TextStyle>
  set: (p: Partial<Prefs>) => void
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({ theme: 'light', paper: 'A4', template: 'resume', lang: 'id', cvLang: 'id', simple: defaultSimple, line: 'solid', styles: defaultStyles, set: (p) => set(p) }),
    { name: 'cv_co_prefs' },
  ),
)