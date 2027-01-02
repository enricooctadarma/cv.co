import { auth } from '../firebase'
import type { CvData } from '../types/cv'
import type { LetterInfo } from '../store/useLetterStore'
import type { Lang, Line, Paper, Part, Simple, TextStyle } from '../store/usePrefs'
import type { Template } from './CvDocument'

type Base = { data: CvData; paper: Paper; lang: Lang; look?: Simple }
export type PdfRequest =
  | (Base & { kind: 'cv'; template: Template; styles: Record<Part, TextStyle>; line: Line })
  | (Base & { kind: 'letter'; info: LetterInfo; timeZone: string })

export const fetchPdf = async (request: PdfRequest, mode: 'preview' | 'download', signal?: AbortSignal) =>
  fetch('/api/pdf', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...request, mode }),
    signal,
  })