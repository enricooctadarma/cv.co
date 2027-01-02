import { Document, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'

const s = StyleSheet.create({
  page: { padding: 32, fontFamily: 'Helvetica', fontSize: 10, color: '#0f172a' },
  title: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: '#0f766e', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5, borderColor: '#cbd5e1' },
})

export async function downloadReceipt(title: string, id: string, rows: string[][]) {
  const blob = await pdf(
    <Document title={`${title} ${id}`}>
      <Page size="A5" style={s.page}>
        <Text style={s.title}>CV.Enrico</Text>
        <Text style={{ marginBottom: 16 }}>{title}</Text>
        {rows.map(([k, v]) => (
          <View key={k} style={s.row}><Text>{k}</Text><Text>{v}</Text></View>
        ))}
      </Page>
    </Document>,
  ).toBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `bukti-${id.slice(0, 11)}.pdf`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}