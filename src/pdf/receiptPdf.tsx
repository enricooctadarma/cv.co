import { Document, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'

const teal = '#0f766e'
const muted = '#64748b'
const line = '#e2e8f0'
const s = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 10, color: '#0f172a' },
  header: { backgroundColor: teal, paddingHorizontal: 32, paddingVertical: 24, color: '#ffffff' },
  brand: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  body: { paddingHorizontal: 32, paddingTop: 24 },
  summary: { alignItems: 'center', backgroundColor: '#f0fdfa', borderRadius: 8, paddingVertical: 18, marginBottom: 20 },
  caption: { color: muted, marginBottom: 6 },
  total: { fontSize: 24, fontFamily: 'Helvetica-Bold', color: teal, lineHeight: 1.2 },
  badge: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, backgroundColor: teal, color: '#ffffff', fontSize: 9, fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 0.5, borderColor: line },
  label: { width: 95, color: muted },
  value: { flex: 1, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  footer: { position: 'absolute', left: 32, right: 32, bottom: 24, paddingTop: 10, borderTopWidth: 0.5, borderColor: line, textAlign: 'center', fontSize: 8, color: muted },
})

export async function downloadReceipt(title: string, id: string, rows: string[][]) {
  // Total dan status ditampilkan besar di atas, sisanya jadi daftar rincian
  const find = (key: string) => rows.find(([k]) => k === key)?.[1]
  const total = find('Total')
  const status = find('Status')
  const details = rows.filter(([k]) => k !== 'Total' && k !== 'Status')
  const en = title.startsWith('Payment')

  const blob = await pdf(
    <Document title={`${title} ${id}`}>
      <Page size="A5" style={s.page}>
        <View style={s.header}>
          <Text style={s.brand}>CV.Enrico</Text>
          <Text>{title}</Text>
        </View>
        <View style={s.body}>
          <View style={s.summary}>
            <Text style={s.caption}>{en ? 'Total paid' : 'Total pembayaran'}</Text>
            <Text style={s.total}>{total}</Text>
            {!!status && <Text style={s.badge}>{status.toUpperCase()}</Text>}
          </View>
          {details.map(([k, v]) => (
            <View key={k} style={s.row}>
              <Text style={s.label}>{k}</Text>
              <Text style={s.value} hyphenationCallback={(word) => [word]}>{v}</Text>
            </View>
          ))}
        </View>
        <Text style={s.footer}>
          {en ? 'This receipt was generated automatically and needs no signature.' : 'Struk ini dibuat otomatis dan sah tanpa tanda tangan.'}
        </Text>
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