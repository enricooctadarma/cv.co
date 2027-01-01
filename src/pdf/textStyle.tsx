import { Text } from '@react-pdf/renderer'
import { useStyleStore, type Family, type Part } from '../store/useStyleStore'
import { parseRich } from './rich'

export const families: Record<Family, string> = { Helvetica: 'Helvetica', Times: 'Times-Roman', Courier: 'Courier' }

// Gaya pilihan pengguna, hanya berisi yang diubah
export function textStyle(part: Part) {
  const p = useStyleStore.getState().parts[part] ?? {}
  return {
    ...(p.font && { fontFamily: families[p.font] }),
    ...(p.size && { fontSize: p.size }),
    ...(p.bold !== undefined && { fontWeight: p.bold ? ('bold' as const) : ('normal' as const) }),
    ...(p.italic !== undefined && { fontStyle: p.italic ? ('italic' as const) : ('normal' as const) }),
    ...(p.underline !== undefined && { textDecoration: p.underline ? ('underline' as const) : ('none' as const) }),
    ...(p.upper !== undefined && { textTransform: p.upper ? ('uppercase' as const) : ('none' as const) }),
    ...(p.align && { textAlign: p.align }),
    ...(p.color && { color: p.color }),
    ...(p.lineHeight && { lineHeight: p.lineHeight }),
  }
}

export const rich = (text: string) =>
  parseRich(text).map((r, i) => (
    <Text key={i} style={{
      ...(r.bold && { fontWeight: 'bold' as const }),
      ...(r.italic && { fontStyle: 'italic' as const }),
      ...(r.underline && { textDecoration: 'underline' as const }),
    }}>{r.text}</Text>
  ))
