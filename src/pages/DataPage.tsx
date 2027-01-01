import { useEffect, useState, type ChangeEvent } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type Control, type Path, type UseFormRegister } from 'react-hook-form'
import RichEditor from '../components/RichEditor'
import { useT } from '../i18n'
import { skillOptions, suggestions } from '../options'
import { asHtml } from '../pdf/richPdf'
import { emptyData, useCvStore } from '../store/useCvStore'
import type { CvData } from '../types/cv'

type FormValues = Omit<CvData, 'skills' | 'softSkills'> & { skills: string; softSkills: string }
type ListName = 'experiences' | 'educations' | 'projects' | 'certificates' | 'languages'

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
const lists: Record<ListName, [string, string, string][]> = {
  experiences: [['category', 'Jenis', 'Type'], ['position', 'Posisi', 'Position'], ['company', 'Perusahaan/Organisasi | Kota', 'Company | City'], ...period, ['description', 'Tugas', 'Duties']],
  educations: [['school', 'Sekolah/Kampus | Kota', 'School | City'], ['major', 'Jurusan | IPK', 'Major | GPA'], ...period],
  projects: [['name', 'Nama proyek', 'Project name'], ['link', 'Link', 'Link'], ['description', 'Deskripsi', 'Description']],
  certificates: [['name', 'Nama sertifikat', 'Certificate'], ['issuer', 'Penerbit', 'Issuer'], ['year', 'Periode', 'Period'], ['description', 'Deskripsi', 'Description']],
  languages: [['name', 'Bahasa', 'Language'], ['level', 'Tingkat', 'Level']],
}

function ListEditor({ name, control, register }: { name: ListName; control: Control<FormValues>; register: UseFormRegister<FormValues> }) {
  const t = useT()
  const { fields, append, remove, move } = useFieldArray({ control, name })
  const add = () => append({ ...Object.fromEntries(lists[name].map(([k]) => [k, ''])), id: crypto.randomUUID() } as never)

  return (
    <div className="space-y-6">
      {fields.map((field, i) => (
        <div key={field.id} className="space-y-3 border-b border-slate-100 pb-5">
          {lists[name].map(([key, id, en]) => {
            const path = `${name}.${i}.${key}` as Path<FormValues>
            if (key === 'description') {
              return (
                <div key={key} className={label}>
                  {t(id, en)}
                  <Controller control={control} name={path} render={({ field: f }) => (
                    <RichEditor value={asHtml(f.value as string, name === 'experiences')} onChange={f.onChange} />
                  )} />
                </div>
              )
            }
            return (
              <label key={key} className={label}>
                {t(id, en)}
                {key === 'category' ? (
                  <select {...register(path)} className={input}>
                    <option value="">{t('Kerja/Magang', 'Work/Internship')}</option>
                    <option value="org">{t('Organisasi', 'Organization')}</option>
                    <option value="volunteer">{t('Relawan', 'Volunteering')}</option>
                  </select>
                ) : (
                  <input type={key === 'start' || key === 'end' ? 'month' : 'text'} list={suggestions[`${name}.${key}`] && `${name}.${key}`} {...register(path)} className={input} />
                )}
              </label>
            )
          })}
          <div className="flex gap-1">
            <button type="button" aria-label={t('Naikkan', 'Move up')} className={ghost} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" aria-label={t('Turunkan', 'Move down')} className={ghost} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>↓</button>
            <button type="button" className={`${ghost} ml-auto text-red-600`} onClick={() => remove(i)}>{t('Hapus', 'Remove')}</button>
          </div>
        </div>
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

export default function DataPage() {
  const t = useT()
  const { data, setData } = useCvStore()
  const { register, control, getValues, setValue, reset } = useForm<FormValues>({ defaultValues: toForm(data) })
  const values = useWatch({ control })
  const [step, setStep] = useState(0)

  useEffect(() => {
    const v = getValues()
    setData({ ...v, skills: toList(v.skills), softSkills: toList(v.softSkills) })
  }, [values, getValues, setData])

  const tabs: { title: string; list?: ListName }[] = [
    { title: t('Data diri', 'Profile') },
    { title: t('Ringkasan', 'Summary') },
    { title: t('Pengalaman', 'Experience'), list: 'experiences' },
    { title: t('Pendidikan', 'Education'), list: 'educations' },
    { title: t('Proyek', 'Projects'), list: 'projects' },
    { title: t('Sertifikat', 'Certificates'), list: 'certificates' },
    { title: t('Keahlian', 'Skills') },
    { title: t('Bahasa', 'Languages'), list: 'languages' },
  ]
  const list = tabs[step].list
  const skillFields = [['skills', 'Hard skill'], ['softSkills', 'Soft skill'], ['tools', 'Software & Tools']] as const

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const img = await createImageBitmap(file)
    const width = Math.min(img.width, img.height * 0.75)
    const height = width / 0.75
    const canvas = document.createElement('canvas')
    canvas.width = 300
    canvas.height = 400
    canvas.getContext('2d')!.drawImage(img, (img.width - width) / 2, (img.height - height) / 2, width, height, 0, 0, 300, 400)
    setValue('photo', canvas.toDataURL('image/jpeg', 0.85))
  }

  return (
    <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-[170px_1fr] lg:h-[calc(100vh-7rem)]">
      {Object.entries(suggestions).map(([id, options]) => (
        <datalist key={id} id={id}>{options.map((o) => <option key={o} value={o} />)}</datalist>
      ))}
      <aside className="flex gap-1 overflow-x-auto bg-slate-50 p-3 sm:flex-col">
        {tabs.map((tab, i) => (
          <button key={i} type="button" onClick={() => setStep(i)}
            className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm ${step === i ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
            {tab.title}
          </button>
        ))}
        <button type="button" className="shrink-0 px-3 text-left text-xs text-red-600"
          onClick={() => window.confirm(t('Hapus semua data?', 'Delete all data?')) && reset(toForm(emptyData))}>
          {t('Kosongkan', 'Clear all')}
        </button>
      </aside>

      <div className="min-h-0 space-y-5 overflow-y-auto p-6">
        <h2 className="text-xl font-bold">{tabs[step].title}</h2>
        {step === 0 && (
          <>
            <div className="flex items-center gap-4">
              {values.photo && <img src={values.photo} alt="" className="h-24 w-18 rounded object-cover" />}
              <label className="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-sm">
                {t('Pilih foto 3x4', 'Choose 3x4 photo')}
                <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
              </label>
              {values.photo && <button type="button" className={ghost} onClick={() => setValue('photo', '')}>{t('Hapus', 'Remove')}</button>}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {profile.map(([name, id, en]) => (
                <label key={name} className={label}>{t(id, en)}<input list={suggestions[name] && name} {...register(name)} className={input} /></label>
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
        {step === 6 && skillFields.map(([name, title]) => (
          <div key={name} className="space-y-2">
            <label className={label}>{title}<input {...register(name)} className={input} /></label>
            <Chips value={values[name] ?? ''} options={skillOptions[name]} onChange={(v) => setValue(name, v)} />
          </div>
        ))}
      </div>
    </div>
  )
}