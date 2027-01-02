// Kode PDF sisi server. Dibundel ke server-dist/pdf.js, lalu dipakai api/pdf.ts
import { Font, renderToBuffer } from '@react-pdf/renderer'
import { parseHTML } from 'linkedom'
import path from 'node:path'
import CvDocument from '../pdf/CvDocument'
import { fontNames } from '../pdf/fonts'
import LetterDocument from '../pdf/LetterDocument'
import { emptyData, upgradeData } from '../store/useCvStore'
import { emptyLetter } from '../store/useLetterStore'
import { defaultStyles, papers, type Line, type Paper, type Simple, type TextStyle } from '../store/usePrefs'

// Node tidak punya DOMParser, padahal richPdf memakainya
globalThis.DOMParser = class {
  parseFromString(html: string) {
    return parseHTML(`<!doctype html><html><body>${html}</body></html>`).document
  }
} as unknown as typeof DOMParser

for (const id of Object.keys(fontNames)) {
  Font.register({
    family: id,
    fonts: [400, 700].flatMap((fontWeight) => (['normal', 'italic'] as const).map((fontStyle) => ({
      src: path.join(process.cwd(), `node_modules/@fontsource/${id}/files/${id}-latin-${fontWeight}-${fontStyle}.woff`),
      fontWeight,
      fontStyle,
    }))),
  })
}
Font.registerHyphenationCallback((word) => [word])

// Isi request datang dari browser, jadi tidak dipercaya
type Raw = Record<string, unknown>
const object = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Raw
const text = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '')
const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 50) : [])
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T) => (options.includes(v as T) ? (v as T) : fallback)
// Gambar hanya boleh data URL, supaya server tidak bisa disuruh membuka alamat atau file lain
const image = (v: unknown) => (typeof v === 'string' && /^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/i.test(v) ? v : '')
const font = (v: unknown, fallback: string) => (typeof v === 'string' && Object.hasOwn(fontNames, v) ? v : fallback)
const color = (v: unknown, fallback: string) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : fallback)
const size = (v: unknown, fallback: number) => (typeof v === 'number' && v >= 6 && v <= 48 ? v : fallback)

const items = (v: unknown, keys: string[]) =>
  list(v).map((item, i) => ({ ...Object.fromEntries(keys.map((k) => [k, text(object(item)[k])])), id: String(i) }))

function cvData(input: unknown) {
  const d = object(upgradeData(object(input))) as Raw
  const strings = Object.fromEntries(Object.entries(emptyData).filter(([, v]) => typeof v === 'string').map(([k]) => [k, text(d[k])]))
  return {
    ...emptyData,
    ...strings,
    photo: image(d.photo),
    experiences: items(d.experiences, ['category', 'position', 'company', 'start', 'end', 'description']),
    organizations: items(d.organizations, ['position', 'company', 'start', 'end', 'description']),
    activities: items(d.activities, ['position', 'company', 'start', 'end', 'description']),
    educations: items(d.educations, ['school', 'location', 'major', 'gpa', 'start', 'end']),
    projects: items(d.projects, ['name', 'link', 'description']),
    certificates: items(d.certificates, ['name', 'issuer', 'year', 'start', 'end', 'code', 'description']),
    languages: items(d.languages, ['name', 'level']),
    skills: list(d.skills).map((v) => text(v, 200)),
    softSkills: list(d.softSkills).map((v) => text(v, 200)),
  } as typeof emptyData
}

const simple = (v: unknown): Simple => {
  const s = object(v)
  return { font: font(s.font, ''), color: color(s.color, ''), size: size(s.size, 0) }
}

const textStyles = (v: unknown) =>
  Object.fromEntries(Object.entries(defaultStyles).map(([part, base]) => {
    const s = object(object(v)[part])
    return [part, {
      font: font(s.font, base.font), color: color(s.color, base.color), size: size(s.size, base.size),
      bold: !!s.bold, italic: !!s.italic, upper: !!s.upper,
    }]
  })) as Record<keyof typeof defaultStyles, TextStyle>

export function renderPdf(input: unknown, watermark: boolean) {
  const r = object(input)
  const data = cvData(r.data)
  const paper = oneOf(r.paper, Object.keys(papers) as Paper[], 'A4')
  const lang = oneOf(r.lang, ['id', 'en'], 'id')
  const look = r.look ? simple(r.look) : undefined

  if (r.kind === 'letter') {
    const raw = object(r.info)
    const info = {
      ...emptyLetter,
      ...Object.fromEntries(Object.keys(emptyLetter).map((k) => [k, text(raw[k])])),
      signature: image(raw.signature),
    }
    return renderToBuffer(<LetterDocument data={data} info={info} paper={paper} lang={lang} look={look} timeZone={text(r.timeZone, 60)} watermark={watermark} />)
  }

  return renderToBuffer(
    <CvDocument data={data} template={oneOf(r.template, ['modern', 'ats', 'resume'], 'resume')} paper={paper} lang={lang} look={look}
      styles={textStyles(r.styles)} line={oneOf<Line>(r.line, ['solid', 'thick', 'double', 'dashed', 'dotted', 'none'], 'solid')} watermark={watermark} />,
  )
}