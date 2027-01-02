import { useState } from 'react'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { useDocs, type CvDoc } from '../store/useDocs'
import { confirmDialog, toast } from './Feedback'

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const plain = (html = '') => html.replace(/<[^>]*>/g, ' ').trim()

export default function CvTools({ doc, onApply }: { doc: CvDoc; onApply: () => void }) {
  const t = useT()
  const patch = useDocs((s) => s.patch)
  const [busy, setBusy] = useState(false)
  const { data, lang } = doc
  const profile = [
    data.headline && `Profesi: ${data.headline}`,
    ...data.experiences.map((e) => `Pengalaman: ${e.position} di ${e.company}. ${plain(e.description)}`),
    ...data.organizations.map((e) => `Organisasi: ${e.position} di ${e.company}. ${plain(e.description)}`),
    ...data.activities.map((e) => `Aktivitas: ${e.position} di ${e.company}. ${plain(e.description)}`),
    ...data.educations.map((e) => `Pendidikan: ${e.major}, ${e.school}`),
    data.skills.length && `Keahlian: ${data.skills.join(', ')}`,
  ].filter(Boolean).join('\n')

  const generate = async () => {
    if (plain(data.summary) && !(await confirmDialog(t('Ganti ringkasan yang sekarang?', 'Replace the current summary?')))) return
    setBusy(true)
    try {
      const res = await fetch('/api/ringkasan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await auth.currentUser?.getIdToken()}` },
        body: JSON.stringify({ profile, lang }),
      })
      if (res.status === 429) return toast(t('Batas 5 ringkasan hari ini sudah habis', 'Daily limit of 5 summaries reached'), 'info')
      if (!res.ok) throw new Error(String(res.status))
      const { text } = await res.json()
      const latest = useDocs.getState().docs.find((d) => d.id === doc.id)
      if (latest?.kind !== 'cv') return
      patch(doc.id, { data: { ...latest.data, summary: `<p>${escape(text)}</p>` } })
      onApply()
      toast(t('Ringkasan dibuat', 'Summary created'))
    } catch (e) {
      console.error(e)
      toast(t('Gagal membuat ringkasan', 'Failed to create the summary'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3">
      <button type="button" onClick={generate} disabled={busy || !profile} className="bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
        {busy ? t('Menulis...', 'Writing...') : t('Buat ringkasan dengan AI', 'Write summary with AI')}
      </button>
      <p className="mt-2 text-xs text-slate-500">
        {profile
          ? t('Data profesi, pengalaman, pendidikan, dan keahlian dikirim ke Google Gemini. Periksa hasilnya.', 'Job title, experience, education, and skills are sent to Google Gemini. Check the result.')
          : t('Isi profesi, pengalaman, atau keahlian dulu.', 'Add a job title, experience, or skills first.')}
      </p>
    </div>
  )
}