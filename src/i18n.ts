import { usePrefs } from './store/usePrefs'

export function useT() {
  const lang = usePrefs((state) => state.lang)
  return (id: string, en: string) => (lang === 'id' ? id : en)
}