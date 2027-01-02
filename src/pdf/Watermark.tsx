import { Text } from '@react-pdf/renderer'

// Hanya dipakai di pratinjau, tidak ikut di PDF unduhan
export default function Watermark() {
  return (
    <>
      {[20, 48, 76].map((top) => (
        <Text key={top} fixed style={{ position: 'absolute', top: `${top}%`, left: 0, right: 0, textAlign: 'center', fontSize: 44, color: '#64748b', opacity: 0.3, transform: 'rotate(-30deg)' }}>
          PRATINJAU CV.Enrico
        </Text>
      ))}
    </>
  )
}