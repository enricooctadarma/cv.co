import Watermark from './Watermark'
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { defaultStyles, papers, type Lang, type Line, type Paper, type Part, type Simple, type TextStyle } from '../store/usePrefs'
import { jobTypes, type CvData, type Experience } from '../types/cv'
import { certDate, formatMonth } from './dates'
import ResumeDocument from './ResumeDocument'
import { asHtml, richPdf } from './richPdf'

export type Template = 'modern' | 'ats' | 'resume'

const labels = {
  id: { locale: 'id-ID', now: 'Sekarang', contact: 'Kontak', summary: 'Ringkasan', exp: 'Pengalaman', edu: 'Pendidikan', pro: 'Proyek', lang: 'Bahasa', cert: 'Pelatihan & Sertifikasi', org: 'Organisasi', volunteer: 'Aktivitas & Relawan', gpa: 'IPK', code: 'Kode sertifikat' },
  en: { locale: 'en-US', now: 'Present', contact: 'Contact', summary: 'Summary', exp: 'Experience', edu: 'Education', pro: 'Projects', lang: 'Languages', cert: 'Training & Certifications', org: 'Organizations', volunteer: 'Activities & Volunteering', gpa: 'GPA', code: 'Credential ID' },
}
const teal = '#115e59'
const s = StyleSheet.create({
  page: { paddingVertical: 32, fontSize: 10, lineHeight: 1.45, color: '#1f2937' },
  side: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 180, backgroundColor: '#f1f5f4' },
  row: { flexDirection: 'row' },
  left: { width: 180, paddingHorizontal: 18 },
  main: { flex: 1, paddingHorizontal: 26 },
  ats: { paddingHorizontal: 40 },
  photo: { width: 90, height: 120, marginBottom: 10 },
  center: { alignSelf: 'center' },
  name: { fontSize: 22, fontWeight: 'bold', lineHeight: 1.2, color: teal },
  heading: { fontSize: 11.5, fontWeight: 'bold', color: teal, marginTop: 14, marginBottom: 6 },
  item: { marginBottom: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  bold: { flex: 1, fontWeight: 'bold', paddingRight: 8 },
  muted: { color: '#6b7280' },
})

type BlockProps = { title: string; show: unknown; children: ReactNode }

export default function CvDocument({ data, template = 'modern', paper = 'A4', lang = 'id', look, styles = defaultStyles, line = 'solid', watermark }: {
  data: CvData; template?: Template; paper?: Paper; lang?: Lang; look?: Simple
  styles?: Record<Part, TextStyle>; line?: Line; watermark?: boolean }) {
  if (template === 'resume') return <ResumeDocument data={data} paper={paper} lang={lang} styles={styles} line={line} watermark={watermark} />

  const t = labels[lang]
  const modern = template === 'modern'
  const month = (m: string) => formatMonth(m, t.locale)
  const size = look?.size || 10
  const scale = size / 10
  const accent = look?.color || teal
  const page = { ...s.page, fontSize: size, ...(look?.font && { fontFamily: look.font }) }
  const heading = { ...s.heading, fontSize: 11.5 * scale, color: accent }
  const range = (a?: string, b?: string) => (a ? `${month(a)} - ${b ? month(b) : t.now}` : b ? month(b) : '')
  const location = [data.address, data.province, data.postalCode].filter(Boolean).join(', ')
  const contacts = [data.email, data.phone, location, data.linkedin, data.website].filter(Boolean)
  const photo = !!data.photo && <Image src={data.photo} style={modern ? [s.photo, s.center] : s.photo} />

  const Block = ({ title, show, children }: BlockProps) =>
    show ? <View><Text style={heading} minPresenceAhead={40}>{title}</Text>{children}</View> : null

  const entry = (key: string, title: string, right: string, sub: string, html = '') => (
    <View key={key} style={s.item}>
      <View style={s.between} wrap={false}><Text style={s.bold}>{title}</Text><Text style={s.muted}>{right}</Text></View>
      {!!sub && <Text style={s.muted}>{sub}</Text>}
      {richPdf(html)}
    </View>
  )

  const extra = (
    <>
      <Block title="Hard Skills" show={data.skills.length}><Text>{data.skills.join(', ')}</Text></Block>
      <Block title="Soft Skills" show={data.softSkills.length}><Text>{data.softSkills.join(', ')}</Text></Block>
      <Block title="Software & Tools" show={data.tools}><Text>{data.tools}</Text></Block>
      <Block title={t.lang} show={data.languages.length}>
        {data.languages.map((l) => <Text key={l.id}>{[l.name, l.level].filter(Boolean).join(': ')}</Text>)}
      </Block>
    </>
  )

  const experience = (list: Experience[]) => list.map((e) =>
    entry(e.id, e.position, range(e.start, e.end), [e.company, jobTypes[e.category]?.[lang === 'id' ? 0 : 1]].filter(Boolean).join(' · '), asHtml(e.description, true)))

  const content = (
    <>
      <Text style={[s.name, { fontSize: 22 * scale, color: accent }]}>{data.fullName}</Text>
      {!!data.headline && <Text>{data.headline}</Text>}
      {!modern && <Text style={s.muted}>{contacts.join(' | ')}</Text>}
      <Block title={t.summary} show={asHtml(data.summary)}>{richPdf(asHtml(data.summary))}</Block>
      <Block title={t.edu} show={data.educations.length}>
        {data.educations.map((e) => entry(e.id, [e.school, e.location].filter(Boolean).join(', '), range(e.start, e.end), [e.major, e.gpa && `${t.gpa}: ${e.gpa}`].filter(Boolean).join(', ')))}
      </Block>
      <Block title={t.exp} show={data.experiences.length}>{experience(data.experiences)}</Block>
      <Block title={t.org} show={data.organizations.length}>{experience(data.organizations)}</Block>
      <Block title={t.volunteer} show={data.activities.length}>{experience(data.activities)}</Block>
      <Block title={t.cert} show={data.certificates.length}>
        {data.certificates.map((c) => entry(c.id, c.name, certDate(c, t.locale), [c.issuer, c.code && `${t.code}: ${c.code}`].filter(Boolean).join(' · '), asHtml(c.description)))}
      </Block>
      <Block title={t.pro} show={data.projects.length}>
        {data.projects.map((p) => entry(p.id, p.name, '', p.link, asHtml(p.description)))}
      </Block>
    </>
  )

  return (
    <Document title={`CV - ${data.fullName}`}>
      <Page size={papers[paper]} style={page}>
        {modern ? (
          <>
            <View style={s.side} fixed />
            <View style={s.row}>
              <View style={s.left}>
                {photo}
                <Block title={t.contact} show={contacts.length}>
                  {contacts.map((c, i) => <Text key={i} style={s.item}>{c}</Text>)}
                </Block>
                {extra}
              </View>
              <View style={s.main}>{content}</View>
            </View>
          </>
        ) : (
          <View style={s.ats}>{photo}{content}{extra}</View>
        )}
        {watermark && <Watermark />}
      </Page>
    </Document>
  )
}