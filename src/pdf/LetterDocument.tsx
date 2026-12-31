import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { LetterInfo } from '../store/useLetterStore'
import { papers, type Lang, type Paper } from '../store/usePrefs'
import type { CvData } from '../types/cv'

const labels = {
  id: { locale: 'id-ID', subject: 'Perihal: Lamaran pekerjaan', attach: 'Lampiran', to: 'Kepada Yth.', place: 'di tempat', greet: 'Dengan hormat,', intro: 'Saya yang bertanda tangan di bawah ini:', fields: ['Nama', 'Alamat', 'No. HP', 'Email', 'Pendidikan'], close: 'Hormat saya,' },
  en: { locale: 'en-GB', subject: 'Subject: Job application for', attach: 'Attachments', to: 'To:', place: '', greet: 'Dear Hiring Manager,', intro: 'My details are as follows:', fields: ['Name', 'Address', 'Phone', 'Email', 'Education'], close: 'Sincerely,' },
}

const s = StyleSheet.create({
  page: { padding: 56, fontSize: 11, lineHeight: 1.5 },
  p: { marginBottom: 10 },
  row: { flexDirection: 'row' },
  label: { width: 120 },
  value: { flex: 1 },
})

export default function LetterDocument({ data, info, paper = 'A4', lang = 'id' }: {
  data: CvData; info: LetterInfo; paper?: Paper; lang?: Lang
}) {
  const t = labels[lang]
  const today = new Date().toLocaleDateString(t.locale, { dateStyle: 'long' })
  const edu = data.educations[0]
  const values = [
    data.fullName,
    [data.address, data.province, data.postalCode].filter(Boolean).join(', '),
    data.phone,
    data.email,
    edu ? [edu.major, edu.school].filter(Boolean).join(', ') : '',
  ]

  return (
    <Document title={`${data.fullName} - ${info.company}`}>
      <Page size={papers[paper]} style={s.page}>
        <Text style={s.p}>{[info.city, today].filter(Boolean).join(', ')}</Text>
        <Text style={s.p}>{t.subject} {info.position}{'\n'}{t.attach}: {info.attachments || '-'}</Text>
        <Text style={s.p}>{[t.to, `HRD ${info.company}`, t.place].filter(Boolean).join('\n')}</Text>
        <Text style={s.p}>{t.greet}</Text>
        <Text style={s.p}>{t.intro}</Text>
        <View style={s.p}>
          {t.fields.map((label, i) => values[i] ? (
            <View key={label} style={s.row}>
              <Text style={s.label}>{label}</Text>
              <Text style={s.value}>: {values[i]}</Text>
            </View>
          ) : null)}
        </View>
        {info.body.split(/\n\s*\n/).map((text, i) => (
          <Text key={i} style={s.p}>{text.trim()}</Text>
        ))}
        <View wrap={false}>
          <Text>{t.close}{'\n\n\n\n'}{data.fullName}</Text>
        </View>
      </Page>
    </Document>
  )
}