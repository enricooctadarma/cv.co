import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { papers, type Lang, type Paper } from '../store/usePrefs'
import type { CvData } from '../types/cv'

export type Template = 'modern' | 'ats'

const labels = {
  id: { contact: 'Kontak', summary: 'Ringkasan', experience: 'Pengalaman', education: 'Pendidikan', projects: 'Proyek', skills: 'Keahlian', languages: 'Bahasa', certificates: 'Sertifikat' },
  en: { contact: 'Contact', summary: 'Summary', experience: 'Experience', education: 'Education', projects: 'Projects', skills: 'Skills', languages: 'Languages', certificates: 'Certificates' },
}

const teal = '#115e59'
const s = StyleSheet.create({
  page: { paddingVertical: 32, fontSize: 10, lineHeight: 1.45, color: '#1f2937' },
  side: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 180, backgroundColor: '#e6f2f0' },
  row: { flexDirection: 'row' },
  left: { width: 180, paddingHorizontal: 18 },
  main: { flex: 1, paddingHorizontal: 26 },
  atsMain: { paddingHorizontal: 40 },
  photo: { width: 100, height: 100, borderRadius: 50, marginBottom: 10 },
  center: { alignSelf: 'center' },
  name: { fontSize: 22, fontWeight: 'bold', lineHeight: 1.2, color: teal },
  headline: { fontSize: 12, marginTop: 3 },
  heading: { fontSize: 11.5, fontWeight: 'bold', color: teal, marginTop: 14, marginBottom: 6 },
  item: { marginBottom: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  bold: { flex: 1, fontWeight: 'bold', paddingRight: 8 },
  muted: { color: '#6b7280' },
})

function Block({ title, show, children }: { title: string; show: unknown; children: ReactNode }) {
  if (!show) return null
  return (
    <View>
      <Text style={s.heading} minPresenceAhead={40}>{title}</Text>
      {children}
    </View>
  )
}

function Entry({ title, right, sub, text }: { title: string; right?: string; sub?: string; text?: string }) {
  return (
    <View style={s.item}>
      <View style={s.between} wrap={false}>
        <Text style={s.bold}>{title}</Text>
        <Text style={s.muted}>{right}</Text>
      </View>
      {!!sub && <Text style={s.muted}>{sub}</Text>}
      {text?.split('\n').filter((line) => line.trim()).map((line, i) => (
        <Text key={i}>• {line.trim()}</Text>
      ))}
    </View>
  )
}

export default function CvDocument({ data, template = 'modern', paper = 'A4', lang = 'id' }: {
  data: CvData; template?: Template; paper?: Paper; lang?: Lang
}) {
  const t = labels[lang]
  const modern = template === 'modern'
  const location = [data.address, data.province, data.postalCode].filter(Boolean).join(', ')
  const contacts = [data.email, data.phone, location, data.linkedin, data.website].filter(Boolean)

  const extra = (
    <>
      <Block title={t.skills} show={data.skills.length}>
        <Text>{data.skills.join(', ')}</Text>
      </Block>
      <Block title={t.languages} show={data.languages}>
        <Text>{data.languages}</Text>
      </Block>
      <Block title={t.certificates} show={data.certificates.length}>
        {data.certificates.map((c) => (
          <View key={c.id} style={s.item}>
            <Text>{c.name}</Text>
            <Text style={s.muted}>{[c.issuer, c.year].filter(Boolean).join(', ')}</Text>
          </View>
        ))}
      </Block>
    </>
  )

  const content = (
    <>
      <Text style={s.name}>{data.fullName}</Text>
      {!!data.headline && <Text style={s.headline}>{data.headline}</Text>}
      {!modern && <Text style={s.muted}>{contacts.join(' | ')}</Text>}
      <Block title={t.summary} show={data.summary}>
        <Text>{data.summary}</Text>
      </Block>
      <Block title={t.experience} show={data.experiences.length}>
        {data.experiences.map((e) => (
          <Entry key={e.id} title={e.position} right={e.period} sub={e.company} text={e.description} />
        ))}
      </Block>
      <Block title={t.education} show={data.educations.length}>
        {data.educations.map((e) => (
          <Entry key={e.id} title={e.school} right={e.period} sub={e.major} />
        ))}
      </Block>
      <Block title={t.projects} show={data.projects.length}>
        {data.projects.map((p) => (
          <Entry key={p.id} title={p.name} sub={p.link} text={p.description} />
        ))}
      </Block>
    </>
  )

  return (
    <Document title={`CV - ${data.fullName}`} author={data.fullName}>
      <Page size={papers[paper]} style={s.page}>
        {modern ? (
          <>
            <View style={s.side} fixed />
            <View style={s.row}>
              <View style={s.left}>
                {!!data.photo && <Image src={data.photo} style={[s.photo, s.center]} />}
                <Block title={t.contact} show={contacts.length}>
                  {contacts.map((c, i) => <Text key={i} style={s.item}>{c}</Text>)}
                </Block>
                {extra}
              </View>
              <View style={s.main}>{content}</View>
            </View>
          </>
        ) : (
          <View style={s.atsMain}>
            {!!data.photo && <Image src={data.photo} style={s.photo} />}
            {content}
            {extra}
          </View>
        )}
      </Page>
    </Document>
  )
}