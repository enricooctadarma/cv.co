import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Template } from '../pdf/CvDocument'
import type { CvData } from '../types/cv'
import { emptyData, upgradeData, type SavedCv } from './useCvStore'
import { emptyLetter, type LetterInfo } from './useLetterStore'
import type { Lang, Paper } from './usePrefs'

type Base = { id: string; name: string; updatedAt: number; paper: Paper; lang: Lang }
export type CvDoc = Base & { kind: 'cv'; template: Template; data: CvData }
export type LetterDoc = Base & { kind: 'letter'; cvId: string; info: LetterInfo }
export type Doc = CvDoc | LetterDoc
type Change = Partial<Omit<CvDoc, 'kind' | 'id'>> & Partial<Omit<LetterDoc, 'kind' | 'id'>>

export const maxDocs = 12

export const docPath = (doc: { kind: Doc['kind']; id: string; name: string }) => {
  const slug = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `/${doc.kind === 'cv' ? 'cv' : 'surat'}/${slug ? `${slug}-` : ''}${doc.id.slice(0, 8)}`
}

export const findDoc = (docs: Doc[], param = '') => docs.find((d) => param.endsWith(d.id.slice(0, 8)))

export const modified = (time: number, lang: 'id' | 'en') => {
  const minutes = Math.round((time - Date.now()) / 60000)
  const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
  const ago = Math.abs(minutes) < 60 ? relative.format(minutes, 'minute')
    : Math.abs(minutes) < 1440 ? relative.format(Math.round(minutes / 60), 'hour')
    : relative.format(Math.round(minutes / 1440), 'day')
  const date = new Date(time).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
  return `${date} (${ago})`
}

export const upgradeDocs = (docs: Doc[]) => docs.map((d) => (d.kind === 'cv' ? { ...d, data: upgradeData(d.data) } : d))

const stable = (value: unknown) =>
  JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v))

type DocsStore = {
  docs: Doc[]
  add: (doc: Doc) => void
  patch: (id: string, change: Change) => void
  remove: (id: string) => void
}

export const useDocs = create<DocsStore>()(
  persist(
    (set) => ({
      docs: [],
      add: (doc) => set((s) => (s.docs.length >= maxDocs ? s : { docs: [...s.docs, doc] })),
      patch: (id, change) => set((s) => {
        const old = s.docs.find((d) => d.id === id) as Record<string, unknown> | undefined
        if (!old || Object.entries(change).every(([k, v]) => stable(old[k]) === stable(v))) return s
        return { docs: s.docs.map((d) => (d.id === id ? ({ ...d, ...change, updatedAt: Date.now() } as Doc) : d)) }
      }),
      remove: (id) => set((s) => ({ docs: s.docs.filter((d) => d.id !== id) })),
    }),
    {
      name: 'cv_co_docs',
      merge: (persisted, current) => ({ ...current, docs: upgradeDocs((persisted as Partial<DocsStore> | undefined)?.docs ?? []) }),
    },
  ),
)

export type Legacy = {
  cv?: Partial<CvData>
  cvs?: { id?: string; name?: string; others?: SavedCv[] }
  letter?: Partial<LetterInfo>
  prefs?: { paper?: Paper; template?: Template; cvLang?: Lang }
}

export function fromLegacy({ cv, cvs, letter, prefs }: Legacy): Doc[] {
  const base = () => ({ updatedAt: Date.now(), paper: prefs?.paper ?? 'A4', lang: prefs?.cvLang ?? 'id' }) as const
  const list = [{ id: cvs?.id, name: cvs?.name ?? 'CV 1', data: cv }, ...(cvs?.others ?? [])]
  const filled = (data?: Partial<CvData>) =>
    Object.entries(data ?? {}).some(([k, v]) => k !== 'bullet' && (Array.isArray(v) ? v.length : v))
  const docs: Doc[] = list.filter((c) => filled(c.data)).map((c) => ({
    ...base(), id: c.id ?? 'utama', kind: 'cv', name: c.name, template: prefs?.template ?? 'resume',
    data: upgradeData(c.data),
  }))
  if (letter?.company || letter?.body) {
    docs.push({
      ...base(), id: 'surat-lama', kind: 'letter', name: letter.company || 'Surat 1',
      cvId: docs[0]?.id ?? '', info: { ...emptyLetter, ...letter },
    })
  }
  return docs
}