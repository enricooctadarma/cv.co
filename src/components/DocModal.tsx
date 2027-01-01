import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useT } from '../i18n'
import type { Template } from '../pdf/CvDocument'
import { emptyData } from '../store/useCvStore'
import { docPath, useDocs, type Doc } from '../store/useDocs'
import { emptyLetter } from '../store/useLetterStore'
import { papers, usePrefs, type Lang, type Paper } from '../store/usePrefs'
import { Modal, toast } from './Feedback'
import TemplatePicker from './TemplatePicker'

const field = 'mt-1.5 w-full border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900'
const label = 'block text-xs font-medium text-slate-500'

export default function DocModal({ kind, doc, onClose }: { kind: Doc['kind']; doc?: Doc; onClose: () => void }) {
  const t = useT()
  const navigate = useNavigate()
  const { docs, add, patch } = useDocs()
  const cvs = docs.filter((d) => d.kind === 'cv')
  const count = docs.filter((d) => d.kind === kind).length + 1
  const [name, setName] = useState(doc?.name ?? (kind === 'cv' ? `CV ${count}` : `Surat ${count}`))
  const [template, setTemplate] = useState<Template>(doc?.kind === 'cv' ? doc.template : 'resume')
  const [paper, setPaper] = useState<Paper>(doc?.paper ?? usePrefs.getState().paper)
  const [lang, setLang] = useState<Lang>(doc?.lang ?? usePrefs.getState().cvLang)
  const [cvId, setCvId] = useState(doc?.kind === 'letter' ? doc.cvId : (cvs[0]?.id ?? ''))
  const blocked = kind === 'letter' && !cvs.length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const title = name.trim()
    if (!title || blocked) return
    const id = doc?.id ?? crypto.randomUUID()
    const shared = { name: title, paper, lang }
    if (doc) {
      const before = useDocs.getState().docs
      patch(id, kind === 'cv' ? { ...shared, template } : { ...shared, cvId })
      if (useDocs.getState().docs !== before) toast(t('Perubahan disimpan', 'Changes saved'))
    } else {
      add(kind === 'cv'
        ? { ...shared, id, kind, template, updatedAt: Date.now(), data: emptyData }
        : { ...shared, id, kind, cvId, updatedAt: Date.now(), info: emptyLetter })
      toast(t('Dokumen dibuat', 'Document created'))
    }
    navigate(docPath({ kind, id, name: title }))
  }

  const title = kind === 'cv' ? 'CV' : t('Surat lamaran', 'Cover letter')

  return (
    <Modal title={doc ? `${t('Buka', 'Open')} ${title}` : `${title} ${t('baru', '(new)')}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className={label}>{t('Nama dokumen', 'Document name')}<input autoFocus value={name} onChange={(e) => setName(e.target.value)} className={`${field} rounded-lg`} /></label>
        {kind === 'cv' && (
          <div className={label}>
            {t('Jenis template', 'Template')}
            <div className="mt-1.5"><TemplatePicker value={template} onChange={setTemplate} /></div>
          </div>
        )}
        {kind === 'letter' && (
          <label className={label}>
            {t('Pakai data dari CV', 'Use data from CV')}
            <select value={cvId} onChange={(e) => setCvId(e.target.value)} className={field}>
              {cvs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            {t('Ukuran kertas', 'Paper size')}
            <select value={paper} onChange={(e) => setPaper(e.target.value as Paper)} className={field}>
              {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className={label}>
            {t('Bahasa dokumen', 'Document language')}
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={field}>
              <option value="id">{t('Indonesia', 'Indonesian')}</option>
              <option value="en">{t('Inggris', 'English')}</option>
            </select>
          </label>
        </div>
        {blocked && <p className="text-sm text-red-600">{t('Buat CV dulu sebelum membuat surat.', 'Create a CV first.')}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">{t('Batal', 'Cancel')}</button>
          <button type="submit" disabled={blocked || !name.trim()} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
            {t('Buka editor', 'Open editor')}
          </button>
        </div>
      </form>
    </Modal>
  )
}