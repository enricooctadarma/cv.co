import { StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'

const marks = StyleSheet.create({
  STRONG: { fontWeight: 'bold' },
  EM: { fontStyle: 'italic' },
  U: { textDecoration: 'underline' },
  S: { textDecoration: 'line-through' },
})

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function asHtml(text = '', list = false) {
  if (text === '<p></p>') return ''
  if (!text || text.startsWith('<')) return text
  const rows = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => `<p>${escape(l)}</p>`)
  return list ? `<ul>${rows.map((r) => `<li>${r}</li>`).join('')}</ul>` : rows.join('')
}

export const plain = (html: string) => (parse(html.replaceAll('</p>', ' </p>')).textContent ?? '').trim()

// 3 = node teks; konstanta Node.TEXT_NODE tidak ada di server
const inline = (node: Node): ReactNode =>
  Array.from(node.childNodes).map((child, i) => {
    if (child.nodeType === 3) return child.textContent
    if (child.nodeName === 'BR') return '\n'
    return <Text key={i} style={marks[child.nodeName as keyof typeof marks]}>{inline(child)}</Text>
  })

export function richPdf(html: string) {
  const blocks = Array.from(parse(html).children)
  // Editor menyisakan paragraf kosong setelah daftar, yang membuat jarak antar bagian melebar
  while (blocks.length && !blocks[blocks.length - 1].textContent?.trim()) blocks.pop()
  return blocks.map((el, i) => {
    if (el.nodeName === 'UL' || el.nodeName === 'OL') {
      return (
        <View key={i} style={{ marginBottom: 4 }}>
          {Array.from(el.children).map((li, n) => (
            <View key={n} style={{ flexDirection: 'row', paddingLeft: 12 }}>
              <Text style={{ width: 18 }}>{el.nodeName === 'OL' ? `${n + 1}.` : '•'}</Text>
              <Text style={{ flex: 1 }}>{inline(li.firstElementChild ?? li)}</Text>
            </View>
          ))}
        </View>
      )
    }
    return <Text key={i} style={{ marginBottom: 4, textAlign: 'justify' }}>{el.textContent ? inline(el) : ' '}</Text>
  })
}