'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input } from '@/components/admin/ConfigFormControls'
import ImageUploadField from '@/components/admin/ImageUploadField'

const GALLERY_ALTS = [
  'Área de recepción — IMPERIUM IURIS',
  'Sala de juntas principal',
  'Lobby de entrada',
  'Lobby con emblema IMPERIUM IURIS',
]

export default function FirmaGallery() {
  const [modalOpen, setModalOpen] = useState(false)
  const { imagenes } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  const galleryImages = imagenes.galeria_nosotros.map((src, i) => ({
    src,
    alt: GALLERY_ALTS[i] ?? 'IMPERIUM IURIS',
  }))
  const [lightbox, setLightbox] = useState<number | null>(null)

  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader eyebrow={imagenes.galeria_nosotros_eyebrow} title={imagenes.galeria_nosotros_titulo} centrado />
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-4">
          {galleryImages.map(({ src, alt }, i) => (
            <button
              type="button"
              key={i}
              data-aparece=""
              onClick={() => setLightbox(i)}
              className="group relative aspect-[3/2] overflow-hidden rounded-md border border-linea transition-colors hover:border-gold"
              aria-label={`Ampliar foto: ${alt}`}
            >
              <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 270px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </button>
          ))}
        </div>
      </div>
      {lightbox !== null && <Visor fotos={galleryImages} inicial={lightbox} onClose={() => setLightbox(null)} />}
    </section>
    </EditableSection>

    <SectionEditModal
      clave="imagenes"
      title="Editar galería de la firma — Nosotros"
      value={imagenes}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('imagenes', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Texto pequeño sobre el título">
            <Input
              value={draft.galeria_nosotros_eyebrow}
              onChange={(e) => setDraft((p) => ({ ...p, galeria_nosotros_eyebrow: e.target.value }))}
            />
          </Field>
          <Field label="Título de la sección">
            <Input
              value={draft.galeria_nosotros_titulo}
              onChange={(e) => setDraft((p) => ({ ...p, galeria_nosotros_titulo: e.target.value }))}
            />
          </Field>
          <div className="space-y-4">
            {draft.galeria_nosotros.map((url, i) => (
              <ImageUploadField
                key={i}
                label={`Imagen ${i + 1}`}
                value={url}
                carpeta="galeria"
                onChange={(newUrl) => setDraft((p) => ({
                  ...p,
                  galeria_nosotros: p.galeria_nosotros.map((u, idx) => (idx === i ? newUrl : u)),
                }))}
              />
            ))}
          </div>
        </>
      )}
    </SectionEditModal>
    </>
  )
}

/** Foto ampliada. <dialog> queda por encima de la cabecera y cierra con Escape. */
function Visor({ fotos, inicial, onClose }: { fotos: { src: string; alt: string }[]; inicial: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(inicial)
  const mover = (paso: number) => setI((n) => (n + paso + fotos.length) % fotos.length)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = ''; dialog?.close() }
  }, [])

  const boton = 'flex h-12 w-12 items-center justify-center rounded-md text-texto transition-colors hover:bg-texto/10'
  return (
    // Las flechas del teclado son un atajo; los botones Anterior y Siguiente hacen lo mismo.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label="Foto ampliada"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1) }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none animate-aparecer bg-card-bg p-0 text-texto"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between py-2 pl-4 pr-2">
          <p className="text-base text-suave" aria-live="polite">Foto {i + 1} de {fotos.length}</p>
          <button type="button" onClick={onClose} aria-label="Cerrar" className={boton}><X size={24} aria-hidden="true" /></button>
        </div>
        <div className="relative min-h-0 flex-1">
          <Image src={fotos[i].src} alt={fotos[i].alt} fill sizes="100vw" className="object-contain" />
        </div>
        <div className="flex justify-center gap-6 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2">
          <button type="button" onClick={() => mover(-1)} aria-label="Foto anterior" className={boton}><ChevronLeft size={26} aria-hidden="true" /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Foto siguiente" className={boton}><ChevronRight size={26} aria-hidden="true" /></button>
        </div>
      </div>
    </dialog>
  )
}
