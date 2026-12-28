'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import LinkExt from '@tiptap/extension-link'
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link,
  Minus,
  Undo,
  Redo,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Button from '@/components/ui/Button'
import Campo from '@/components/ui/Campo'

type Props = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

function Herramienta({ titulo, activa, onClick, Icono, desactivada }: {
  titulo: string; activa?: boolean; onClick: () => void; Icono: LucideIcon; desactivada?: boolean
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={activa}
      disabled={desactivada}
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-md transition-colors disabled:text-campo ${
        activa ? 'bg-texto/20 text-acento' : 'text-texto hover:bg-texto/10'
      }`}
    >
      <Icono size={20} aria-hidden="true" />
    </button>
  )
}

export default function TipTapEditor({ value, onChange, placeholder = 'Escriba aquí' }: Props) {
  const [enlace, setEnlace] = useState<string | null>(null)

  // Último HTML conocido: abrir un artículo no debe contar como un cambio.
  const ultimo = useRef(value)
  const editor = useEditor({
    // Sin esto, los botones de formato no muestran si están activos hasta escribir.
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        trailingNode: false,
      }),
      Placeholder.configure({ placeholder }),
      LinkExt.configure({ openOnClick: false, HTMLAttributes: { class: 'text-acento underline' } }),
    ],
    content: value,
    onUpdate({ editor }) {
      ultimo.current = editor.getHTML()
      onChange(ultimo.current)
    },
    editorProps: {
      attributes: {
        class: 'prose max-w-none min-h-[20rem] px-4 py-4 focus:outline-none',
        'aria-label': 'Texto del artículo',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
  })

  // Sync value when parent changes (e.g. load from DB)
  useEffect(() => {
    if (!editor || value === ultimo.current) return
    ultimo.current = value
    editor.commands.setContent(value, { emitUpdate: false })
  }, [editor, value])

  if (!editor) return null

  function aplicarEnlace() {
    const url = enlace?.trim() ?? ''
    if (url === '') editor?.chain().focus().extendMarkRange('link').unsetLink().run()
    else editor?.chain().focus().extendMarkRange('link').setLink({ href: /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? url : `https://${url}` }).run()
    setEnlace(null)
  }

  const sinSeleccion = editor.state.selection.empty && !editor.isActive('link')

  return (
    <div className="rounded-md border border-campo bg-panel focus-within:border-suave">
      <div role="toolbar" aria-label="Formato del texto" className="sticky top-14 z-10 rounded-t-md border-b border-linea bg-barra lg:top-0">
        <div className="flex flex-wrap items-center p-1">
          <Herramienta titulo="Negrita" activa={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} Icono={Bold} />
          <Herramienta titulo="Cursiva" activa={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} Icono={Italic} />
          <Herramienta titulo="Título" activa={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} Icono={Heading2} />
          <Herramienta titulo="Subtítulo" activa={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} Icono={Heading3} />
          <Herramienta titulo="Lista con viñetas" activa={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} Icono={List} />
          <Herramienta titulo="Lista numerada" activa={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} Icono={ListOrdered} />
          <Herramienta titulo="Enlace" activa={editor.isActive('link')} onClick={() => setEnlace(enlace === null ? (editor.getAttributes('link').href ?? '') : null)} Icono={Link} />
          <Herramienta titulo="Línea divisoria" onClick={() => editor.chain().focus().setHorizontalRule().run()} Icono={Minus} />
          <Herramienta titulo="Deshacer" desactivada={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} Icono={Undo} />
          <Herramienta titulo="Rehacer" desactivada={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} Icono={Redo} />
        </div>
        {enlace !== null && (
          <div className="border-t border-linea p-3">
            {sinSeleccion ? (
              <p className="text-base text-suave">Primero seleccione en el texto las palabras que llevarán el enlace.</p>
            ) : (
              <>
                <Campo etiqueta="Dirección del enlace" ayuda="Déjela vacía para quitar el enlace.">
                  {(c) => (
                    <input {...c} inputMode="url" autoCapitalize="none" spellCheck={false} value={enlace}
                      onChange={(e) => setEnlace(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarEnlace() } if (e.key === 'Escape') setEnlace(null) }} />
                  )}
                </Campo>
                <div className="mt-3 flex gap-3">
                  <Button compacto variant="secondary" onClick={() => setEnlace(null)}>Cancelar</Button>
                  <Button compacto variant="secondary" onClick={aplicarEnlace}>Aplicar enlace</Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <EditorContent editor={editor} />
    </div>
  )
}
