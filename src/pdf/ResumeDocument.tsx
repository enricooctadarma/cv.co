import Watermark from './Watermark'
import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { papers, type Lang, type Line, type Paper, type Part, type TextStyle } from '../store/usePrefs'
import { jobTypes, type CvData, type Experience } from '../types/cv'
import { certDate, formatMonth } from './dates'
import { asHtml, richPdf } from './richPdf'

const labels = {
  id: { locale: 'id-ID', now: 'Sekarang', edu: 'Pendidikan', work: 'Pengalaman Profesional', org: 'Pengalaman Organisasi', volunteer: 'Aktivitas & Relawan', cert: 'Pelatihan & Sertifikasi', pro: 'Proyek', skill: 'Keahlian', lang: 'Bahasa', tech: 'Hard Skills', gpa: 'IPK', code: 'Kode sertifikat' },
  en: { locale: 'en-US', now: 'Present', edu: 'Education', work: 'Professional Experience', org: 'Organizational Experience', volunteer: 'Activities & Volunteering', cert: 'Training & Certifications', pro: 'Projects', skill: 'Skills', lang: 'Languages', tech: 'Hard Skills', gpa: 'GPA', code: 'Credential ID' },
}

const borders = StyleSheet.create({
  solid: { borderBottomWidth: 1 },
  thick: { borderBottomWidth: 2.5 },
  double: { borderTopWidth: 0.8, borderBottomWidth: 0.8, height: 3 },
  dashed: { borderBottomWidth: 1, borderBottomStyle: 'dashed' },
  dotted: { borderBottomWidth: 1.5, borderBottomStyle: 'dotted' },
  none: {},
})

const css = (v: TextStyle) => ({
  fontFamily: v.font,
  fontSize: v.size,
  fontWeight: v.bold ? 700 : 400,
  fontStyle: v.italic ? ('italic' as const) : ('normal' as const),
  textTransform: v.upper ? ('uppercase' as const) : ('none' as const),
  color: v.color,
})
const url = (link: string) => (link.startsWith('http') ? link : `https://${link}`)

export default function ResumeDocument({ data, paper, lang, styles, line, watermark }: {
  data: CvData; paper: Paper; lang: Lang; styles: Record<Part, TextStyle>; line: Line; watermark?: boolean }) {
  const t = labels[lang]

  const s = StyleSheet.create({
    page: { paddingVertical: 34, paddingHorizontal: 36, lineHeight: 1.4, ...css(styles.body) },
    header: { justifyContent: 'center' },
    headerPhoto: { minHeight: 84, paddingHorizontal: 72 },
    photo: { position: 'absolute', top: 0, right: 0, width: 63, height: 84 },
    name: { ...css(styles.name), lineHeight: 1.2, textAlign: 'center', marginBottom: 4 },
    center: { textAlign: 'center' },
    summary: { marginTop: 12 },
    head: { marginTop: 12, marginBottom: 8 },
    heading: { ...css(styles.heading), marginBottom: 3 },
    item: { marginBottom: 6 },
    between: { flexDirection: 'row', justifyContent: 'space-between' },
    subtitle: { ...css(styles.subtitle), flex: 1, paddingRight: 8 },
    date: { color: '#6b6b6b' },
  })

  const section = (title: string, show: unknown, children: ReactNode) =>
    show ? (
      <View>
        <View style={s.head} wrap={false} minPresenceAhead={40}>
          <Text style={s.heading}>{title}</Text>
          <View style={[borders[line], { borderColor: styles.heading.color }]} />
        </View>
        {children}
      </View>
    ) : null

  const row = (left: string, right?: string) => (
    <View style={s.between} wrap={false}>
      <Text style={s.subtitle}>{left}</Text>
      {!!right && <Text style={s.date}>({right})</Text>}
    </View>
  )

  const month = (m: string) => formatMonth(m, t.locale)
  const range = (a?: string, b?: string) => (a ? `${month(a)} – ${b ? month(b) : t.now}` : b ? month(b) : '')
  const links = [data.linkedin, ...data.website.split(',')].map((l) => l.trim()).filter(Boolean)
  const contact = [[data.address, data.province].filter(Boolean).join(', '), data.phone, data.email].filter(Boolean)

  const experience = (list: Experience[]) => list.map((e, i) => {
    const same = i > 0 && list[i - 1].company === e.company
    const date = range(e.start, e.end)
    return (
      <View key={e.id} style={s.item}>
        {!same && row(e.company, date)}
        <View style={s.between}>
          <Text>{[e.position, jobTypes[e.category]?.[lang === 'id' ? 0 : 1]].filter(Boolean).join(' · ')}</Text>
          {same && !!date && <Text style={s.date}>({date})</Text>}
        </View>
        {richPdf(asHtml(e.description, true))}
      </View>
    )
  })

  return (
    <Document title={`CV - ${data.fullName}`}>
      <Page size={papers[paper]} style={s.page}>
        <View style={data.photo ? [s.header, s.headerPhoto] : s.header}>
          {!!data.photo && <Image src={data.photo} style={s.photo} />}
          <Text style={s.name}>{data.fullName}</Text>
          <Text style={s.center}>{contact.join(' • ')}</Text>
          <Text style={s.center}>
            {links.map((l, i) => <Text key={l}>{i > 0 ? ' • ' : ''}<Link src={url(l)}>{l}</Link></Text>)}
          </Text>
        </View>
        <View style={s.summary}>{richPdf(asHtml(data.summary))}</View>

        {section(t.edu, data.educations.length, data.educations.map((e) => (
          <View key={e.id} style={s.item}>
            {row([e.school, e.location].filter(Boolean).join(', '), range(e.start, e.end))}
            <Text>{[e.major, e.gpa && `${t.gpa}: ${e.gpa}`].filter(Boolean).join(', ')}</Text>
          </View>
        )))}
        {section(t.work, data.experiences.length, experience(data.experiences))}
        {section(t.org, data.organizations.length, experience(data.organizations))}
        {section(t.volunteer, data.activities.length, experience(data.activities))}
        {section(t.cert, data.certificates.length, data.certificates.map((c) => (
          <View key={c.id} style={s.item}>
            {row(c.name, certDate(c, t.locale))}
            {!!c.issuer && <Text>{c.issuer}</Text>}
            {!!c.code && <Text>{t.code}: {c.code}</Text>}
            {richPdf(asHtml(c.description))}
          </View>
        )))}
        {section(t.pro, data.projects.length, data.projects.map((p) => (
          <View key={p.id} style={s.item}>
            {row(p.name)}
            {!!p.link && <Link src={url(p.link)}>{p.link}</Link>}
            {richPdf(asHtml(p.description))}
          </View>
        )))}
        {section(t.skill, data.skills.length || data.softSkills.length || data.tools, (
          <View>
            {!!data.skills.length && <Text>{t.tech}: {data.skills.join(', ')}.</Text>}
            {!!data.softSkills.length && <Text>Soft Skills: {data.softSkills.join(', ')}.</Text>}
            {!!data.tools && <Text>Software & Tools: {data.tools}</Text>}
          </View>
        ))}
        {section(t.lang, data.languages.length, (
          <Text>{data.languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ')}</Text>
        ))}
        {watermark && <Watermark />}
      </Page>
    </Document>
  )
}