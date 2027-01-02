import Watermark from './Watermark'
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { LetterInfo } from '../store/useLetterStore'
import { papers, type Lang, type Paper, type Simple } from '../store/usePrefs'
import type { CvData } from '../types/cv'
import { richPdf } from './richPdf'

const labels = {
  id: { locale: 'id-ID', subject: 'Perihal', job: 'Lamaran pekerjaan', attach: 'Lampiran', to: 'Kepada Yth.', place: 'di tempat', greet: 'Dengan hormat,', intro: 'Saya yang bertanda tangan di bawah ini:', fields: ['Nama', 'Alamat', 'No. HP', 'Email', 'Pendidikan'], close: 'Hormat saya,' },
  en: { locale: 'en-GB', subject: 'Subject', job: 'Job application for', attach: 'Attachments', to: 'To:', place: '', greet: 'Dear Hiring Manager,', intro: 'My details are as follows:', fields: ['Name', 'Address', 'Phone', 'Email', 'Education'], close: 'Sincerely,' },
}

const s = StyleSheet.create({
  page: { paddingTop: 72, paddingBottom: 56, paddingHorizontal: 68, fontSize: 11, lineHeight: 1.5 },
  date: { textAlign: 'right', marginBottom: 16 },
  p: { marginBottom: 12 },
  row: { flexDirection: 'row' },
  label: { width: 90 },
  value: { flex: 1 },
  sign: { marginTop: 16, alignSelf: 'flex-end', width: 170, alignItems: 'center' },
  image: { width: 130, height: 49, marginVertical: 4 },
  gap: { height: 57 },
})

export default function LetterDocument({ data, info, paper = 'A4', lang = 'id', look, timeZone, watermark }: {
  data: CvData; info: LetterInfo; paper?: Paper; lang?: Lang; look?: Simple; timeZone?: string; watermark?: boolean }) {
  const t = labels[lang]
  // Server memakai UTC, jadi tanggal surat mengikuti zona waktu browser
  const date = (zone: string) => new Date().toLocaleDateString(t.locale, { dateStyle: 'long', timeZone: zone })
  let today: string
  try { today = date(timeZone || 'Asia/Jakarta') } catch { today = date('Asia/Jakarta') }
  const edu = data.educations[0]
  const size = look?.size || 11
  const page = { ...s.page, fontSize: size, ...(look?.font && { fontFamily: look.font }), ...(look?.color && { color: look.color }) }
  const values = [
    data.fullName,
    [data.address, data.province, data.postalCode].filter(Boolean).join(', '),
    data.phone,
    data.email,
    edu ? [edu.major, edu.school].filter(Boolean).join(' - ').split('|').map((v) => v.trim()).join(', ') : '',
  ]
  const row = (label: string, value: string) => (
    <View key={label} style={s.row}><Text style={[s.label, { width: (90 * size) / 11 }]}>{label}</Text><Text style={s.value}>: {value}</Text></View>
  )

  return (
    <Document title={`${data.fullName} - ${info.company}`}>
      <Page size={papers[paper]} style={page}>
        <Text style={s.date}>{[info.city, today].filter(Boolean).join(', ')}</Text>
        <View style={s.p}>
          {row(t.subject, `${t.job} ${info.position}`)}
          {row(t.attach, info.attachments || '-')}
        </View>
        <Text style={s.p}>{[t.to, `HRD ${info.company}`, t.place].filter(Boolean).join('\n')}</Text>
        <Text style={s.p}>{t.greet}</Text>
        <Text style={s.p}>{t.intro}</Text>
        <View style={[s.p, { paddingLeft: 24 }]}>
          {t.fields.map((label, i) => (values[i] ? row(label, values[i]) : null))}
        </View>
        {richPdf(info.body)}
        <View style={s.sign} wrap={false}>
          <Text>{t.close}</Text>
          {info.signature ? <Image src={info.signature} style={s.image} /> : <View style={s.gap} />}
          <Text>{data.fullName}</Text>
        </View>
        {watermark && <Watermark />}
      </Page>
    </Document>
  )
}