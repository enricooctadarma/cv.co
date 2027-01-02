import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect } from 'react'
import { useT } from '../i18n'

export default function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const t = useT()
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: false })],
    content: value,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: 'min-h-40 p-3 text-sm text-justify outline-none [&_p]:min-h-5 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5' } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  useEffect(() => {
    if (editor && !editor.isDestroyed && value !== editor.getHTML()) editor.commands.setContent(value)
  }, [editor, value])

  if (!editor || editor.isDestroyed) return null
  const run = () => editor.chain().focus()
  const tools: [string, () => void, boolean?][] = [
    ['B', () => run().toggleBold().run(), editor.isActive('bold')],
    ['I', () => run().toggleItalic().run(), editor.isActive('italic')],
    ['U', () => run().toggleUnderline().run(), editor.isActive('underline')],
    [t('• Daftar', '• List'), () => run().toggleBulletList().run(), editor.isActive('bulletList')],
    [t('1. Daftar', '1. List'), () => run().toggleOrderedList().run(), editor.isActive('orderedList')],
    [t('Urungkan', 'Undo'), () => run().undo().run()],
    [t('Ulangi', 'Redo'), () => run().redo().run()],
  ]

  return (
    <div className="mt-1.5 overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-2">
        {tools.map(([text, action, active]) => (
          <button key={text} type="button" onClick={action} className={`px-2.5 py-1 text-sm ${active ? 'bg-teal-700 text-white' : 'hover:bg-slate-200'}`}>{text}</button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}