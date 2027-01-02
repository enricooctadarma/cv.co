import Select from '../components/Select'
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type Control, type Path, type UseFormRegister } from 'react-hook-form'
import { confirmDialog, toast } from '../components/Feedback'
import MonthInput from '../components/MonthInput'
import RichEditor from '../components/RichEditor'
import { useT } from '../i18n'
import Suggest from '../components/Suggest'
import { skillOptions, suggestions } from '../options'
import { asHtml } from '../pdf/richPdf'
import { emptyData } from '../store/useCvStore'
import { useDocs, type CvDoc } from '../store/useDocs'
import { jobTypes, type CvData } from '../types/cv'

type FormValues = Omit<CvData, 'skills' | 'softSkills'> & { skills: string; softSkills: string }
type ListName = 'educations' | 'experiences' | 'organizations' | 'activities' | 'certificates' | 'projects' | 'languages'

const input = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900'
const label = 'block text-xs font-medium text-slate-500'
const ghost = 'rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-30'
const toList = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean)
const toForm = (d: CvData): FormValues => ({ ...d, skills: d.skills.join(', '), softSkills: d.softSkills.join(', ') })

const profile = [
  ['fullName', 'Nama lengkap', 'Full name'], ['headline', 'Profesi', 'Job title'],
  ['email', 'Email', 'Email'], ['phone', 'No. HP', 'Phone'],
  ['address', 'Kota', 'City'], ['province', 'Provinsi', 'Province'],
  ['postalCode', 'Kode pos', 'Postal code'], ['linkedin', 'LinkedIn', 'LinkedIn'],
  ['website', 'Website/GitHub, pisahkan dengan koma', 'Website/GitHub, comma separated'],
] as const

const period: [string, string, string][] = [['start', 'Mulai', 'Start'], ['end', 'Selesai (kosongkan jika masih berjalan)', 'End (empty if ongoing)']]
const involvement: [string, string, string][] = [['position', 'Posisi', 'Position'], ...period, ['description', 'Tugas', 'Duties']]
const lists: Record<ListName, [string, string, string][]> = {
  educations: [['school', 'Sekolah/Kampus', 'School'], ['location', 'Lokasi (kota)', 'Location (city)'], ['major', 'Jurusan', 'Major'], ['gpa', 'IPK / Nilai (opsional)', 'GPA (optional)'], ...period],
  experiences: [['category', 'Jenis pekerjaan', 'Employment type'], ['position', 'Posisi', 'Position'], ['company', 'Perusahaan | Kota', 'Company | City'], ...period, ['description', 'Tugas', 'Duties']],
  organizations: [['company', 'Nama organisasi', 'Organization name'], ...involvement],
  activities: [['company', 'Nama kegiatan/komunitas', 'Activity or community'], ...involvement],
  projects: [['name', 'Nama proyek', 'Project name'], ['link', 'Link', 'Link'], ['description', 'Deskripsi', 'Description']],
  certificates: [['name', 'Nama sertifikasi/pelatihan', 'Certification or training'], ['issuer', 'Lembaga penyelenggara', 'Issuing organization'], ['description', 'Deskripsi', 'Description'], ['start', 'Mulai', 'Start'], ['end', 'Selesai (opsional)', 'End (optional)'], ['code', 'Kode sertifikat (opsional)', 'Credential ID (optional)']],
  languages: [['name', 'Bahasa', 'Language'], ['level', 'Tingkat', 'Level']],
}

function Entry({ title, startOpen, children }: { title: string; startOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-xl border border-slate-200">
      <summary className="cursor-pointer truncate px-4 py-3 text-sm font-semibold">{title}</summary>
      <div className="space-y-3 border-t border-slate-100 p-4">{children}</div>
    </details>
  )
}

function ListEditor({ name, control, register }: { name: ListName; control: Control<FormValues>; register: UseFormRegister<FormValues> }) {
  const t = useT()
  const { fields, append, remove, move } = useFieldArray({ control, name })
  const values = useWatch({ control, name }) as unknown as Record<string, string>[] | undefined
  const added = useRef(false)
  const add = () => {
    added.current = true
    toast(t('Isian ditambahkan', 'Entry added'))
    append({ ...Object.fromEntries(lists[name].map(([k]) => [k, ''])), id: crypto.randomUUID() } as never)
  }
  const titleKey = { educations: 'school', experiences: 'position', organizations: 'company', activities: 'company', certificates: 'name', projects: 'name', languages: 'name' }[name]

  return (
    <div className="space-y-3">
      {fields.map((field, i) => (
        <Entry key={field.id} title={values?.[i]?.[titleKey] || `${t('Isian', 'Entry')} ${i + 1}`}
          startOpen={fields.length === 1 || (added.current && i === fields.length - 1)}>
          {lists[name].map(([key, id, en]) => {
            const path = `${name}.${i}.${key}` as Path<FormValues>
            if (key === 'description') {
              return (
                <div key={key} className={label}>
                  {t(id, en)}
                  <Controller control={control} name={path} render={({ field: f }) => (
                    <RichEditor value={asHtml(f.value as string, name !== 'certificates' && name !== 'projects')} onChange={f.onChange} />
                  )} />
                </div>
              )
            }
            if (key === 'start' || key === 'end') {
              return (
                <div key={key} className={label}>
                  {t(id, en)}
                  <Controller control={control} name={path} render={({ field: f }) => (
                    <MonthInput value={f.value as string} onChange={f.onChange} />
                  )} />
                </div>
              )
            }
            return (
              <label key={key} className={label}>
                {t(id, en)}
                {key === 'category' ? (
                  <Controller control={control} name={path as never} render={({ field }) => (
                    <Select value={String(field.value ?? '')} onChange={field.onChange} className={input}>
                    <option value="">{t('Pilih jenis', 'Select type')}</option>
                    {Object.entries(jobTypes).map(([key, [idText, enText]]) => <option key={key} value={key}>{t(idText, enText)}</option>)}
                  </Select>
                  )} />
                ) : (
                  <Suggest options={suggestions[`${name}.${key}`]} {...register(path)} className={input} />
                )}
              </label>
            )
          })}
          <div className="flex gap-1">
            <button type="button" aria-label={t('Naikkan', 'Move up')} className={ghost} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" aria-label={t('Turunkan', 'Move down')} className={ghost} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>↓</button>
            <button type="button" className={`${ghost} ml-auto text-red-600`} onClick={async () => {
              if (!(await confirmDialog(t('Hapus isian ini?', 'Delete this entry?'), true))) return
              remove(i)
              toast(t('Isian dihapus', 'Entry deleted'))
            }}>{t('Hapus', 'Remove')}</button>
          </div>
        </Entry>
      ))}
      <button type="button" className="w-full rounded-lg bg-teal-50 py-2.5 text-sm font-medium text-teal-800" onClick={add}>{t('Tambah isian', 'Add entry')}</button>
    </div>
  )
}

function Chips({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const chosen = toList(value)
  const toggle = (o: string) => onChange((chosen.includes(o) ? chosen.filter((c) => c !== o) : [...chosen, o]).join(', '))

  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={chosen.includes(o)} onClick={() => toggle(o)}
          className={`rounded-full px-3 py-1 text-xs ${chosen.includes(o) ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}

export default function DataPage({ id }: { id: string }) {
  const t = useT()
  const patch = useDocs((s) => s.patch)
  const [data] = useState(() => (useDocs.getState().docs.find((d) => d.id === id) as CvDoc).data)
  const { register, control, getValues, setValue, reset } = useForm<FormValues>({ defaultValues: toForm(data) })
  const values = useWatch({ control })
  const [step, setStep] = useState(0)

  useEffect(() => {
    const v = getValues()
    // Disalin utuh: react-hook-form mengubah array-nya langsung, sehingga tanpa salinan
    // perubahan di isian baru dianggap sama dengan yang tersimpan dan tidak muncul di preview
    patch(id, { data: structuredClone({ ...v, skills: toList(v.skills), softSkills: toList(v.softSkills) }) })
  }, [values, getValues, patch, id])

  const tabs: { title: string; list?: ListName }[] = [
    { title: t('Data diri', 'Profile') },
    { title: t('Ringkasan', 'Summary') },
    { title: t('Pendidikan', 'Education'), list: 'educations' },
    { title: t('Pengalaman', 'Experience'), list: 'experiences' },
    { title: t('Organisasi', 'Organizations'), list: 'organizations' },
    { title: t('Aktivitas', 'Activities'), list: 'activities' },
    { title: t('Sertifikasi', 'Certifications'), list: 'certificates' },
    { title: t('Proyek', 'Projects'), list: 'projects' },
    { title: t('Keahlian', 'Skills') },
    { title: t('Bahasa', 'Languages'), list: 'languages' },
  ]
  const list = tabs[step].list
  const filled = (text?: string) => !!text?.replace(/<[^>]*>/g, '').trim()
  const done = [
    filled(values.fullName) && filled(values.email) && filled(values.phone),
    filled(values.summary),
    !!values.educations?.some((e) => filled(e.school)),
    !!values.experiences?.some((e) => filled(e.position) || filled(e.company)),
    !!values.organizations?.some((e) => filled(e.company)),
    !!values.activities?.some((e) => filled(e.company)),
    !!values.certificates?.some((e) => filled(e.name)),
    !!values.projects?.some((e) => filled(e.name)),
    !!toList(values.skills ?? '').length,
    !!values.languages?.some((e) => filled(e.name)),
  ]
  const required = [0, 1, 2, 3, 8, 9]
  const percent = Math.round((required.filter((i) => done[i]).length / required.length) * 100)
  const body = useRef<HTMLDivElement>(null)
  const go = (next: number) => {
    setStep(next)
    body.current?.scrollTo(0, 0)
    if (window.innerWidth < 1024) body.current?.scrollIntoView()
  }
  const skillFields = [['skills', 'Hard skill'], ['softSkills', 'Soft skill'], ['tools', 'Software & Tools']] as const

  const clearAll = async () => {
    if (!(await confirmDialog(t('Kosongkan semua isian CV ini?', 'Clear every field in this CV?'), true))) return
    reset(toForm(emptyData))
    toast(t('Isian dikosongkan', 'Fields cleared'))
  }

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const img = await createImageBitmap(file)
      const width = Math.min(img.width, img.height * 0.75)
      const height = width / 0.75
      const canvas = document.createElement('canvas')
      canvas.width = 300
      canvas.height = 400
      const ctx = canvas.getContext('2d')!
      // JPEG tidak punya transparansi, tanpa ini latar PNG jadi hitam
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 300, 400)
      ctx.drawImage(img, (img.width - width) / 2, (img.height - height) / 2, width, height, 0, 0, 300, 400)
      setValue('photo', canvas.toDataURL('image/jpeg', 0.85))
    } catch {
      toast(t('File foto tidak bisa dibaca', 'Could not read that photo'), 'error')
    } finally {
      input.value = '' // supaya foto yang sama bisa dipilih lagi
    }
  }

  return (
    <div className="grid overflow-clip rounded-2xl border border-slate-200 bg-white sm:grid-cols-[170px_1fr] lg:h-[calc(100vh-11rem)]">
      <aside className="flex gap-1 overflow-x-auto bg-slate-50 p-3 sm:flex-col">
        {tabs.map((tab, i) => (
          <button key={i} type="button" onClick={() => go(i)}
            className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm ${step === i ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
            {tab.title}{done[i] && <span className="ml-1 text-emerald-500">✓</span>}
          </button>
        ))}
      </aside>

      <div ref={body} className="min-h-0 scroll-mt-20 space-y-5 p-6 lg:overflow-y-auto">
        <div>
          <p className="mb-1 text-xs text-slate-500">{t('Kelengkapan CV', 'CV completeness')}: {percent}%</p>
          <div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${percent}%` }} /></div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{tabs[step].title}</h2>
          <button type="button" onClick={clearAll} className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
            <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
            {t('Kosongkan', 'Clear')}
          </button>
        </div>
        {step === 0 && (
          <>
            <div className="flex items-center gap-4">
              {values.photo && <img src={values.photo} alt="" className="h-24 w-18 rounded object-cover" />}
              <label className="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-sm">
                {t('Pilih foto 3x4', 'Choose 3x4 photo')}
                <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
              </label>
              {values.photo && <button type="button" className={ghost} onClick={() => { setValue('photo', ''); toast(t('Foto dihapus', 'Photo removed')) }}>{t('Hapus', 'Remove')}</button>}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {profile.map(([name, id, en]) => (
                <label key={name} className={label}>{t(id, en)}<Suggest options={suggestions[name]} {...register(name)} className={input} /></label>
              ))}
            </div>
          </>
        )}
        {step === 1 && (
          <Controller control={control} name="summary" render={({ field }) => (
            <RichEditor value={asHtml(field.value)} onChange={field.onChange} />
          )} />
        )}
        {list && <ListEditor key={list} name={list} control={control} register={register} />}
        {step === 8 && skillFields.map(([name, title]) => (
          <div key={name} className="space-y-2">
            <label className={label}>{title}<input {...register(name)} className={input} /></label>
            <Chips value={values[name] ?? ''} options={skillOptions[name]} onChange={(v) => setValue(name, v)} />
          </div>
        ))}
        <div className="flex justify-between border-t border-slate-100 bg-white pt-4 max-lg:sticky max-lg:bottom-0 max-lg:pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <button type="button" className={ghost} disabled={step === 0} onClick={() => go(step - 1)}>← {t('Kembali', 'Back')}</button>
          {step < tabs.length - 1 && (
            <button type="button" onClick={() => go(step + 1)} className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white">{t('Lanjut', 'Next')} →</button>
          )}
        </div>
      </div>
    </div>
  )
}