'use client'

import { useState } from 'react'
import Link from 'next/link'
import SectionHeader from '@/components/ui/SectionHeader'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input } from '@/components/admin/ConfigFormControls'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'

type ArticuloPreview = {
  slug: string
  titulo: string
  categoria: string
  resumen: string
  tiempo_lectura: string
}

export default function BlogPreviewClient({ articulos }: { articulos: ArticuloPreview[] }) {
  const [modalOpen, setModalOpen] = useState(false)
  const { blog_preview } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  if (articulos.length === 0) return null

  return (
    <>
      <EditableSection onEdit={() => setModalOpen(true)}>
        <section className="sobre-piedra bg-stone py-12 lg:py-20">
          <div className="contenedor">
            <SectionHeader
              eyebrow={blog_preview.eyebrow}
              title={blog_preview.titulo}
              subtitle={blog_preview.subtitulo}
              centrado
            />
            <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
              {articulos.map((art) => (
                <article key={art.slug} data-aparece="" className="alza rounded-[10px] border border-linea bg-panel p-5 lg:p-7">
                  <p className="text-sm text-suave">{art.categoria} · {art.tiempo_lectura}</p>
                  <h3 className="titulo-fila mt-1">
                    <Link href={`/blog/${art.slug}`} className="inline-block py-1 hover:underline hover:underline-offset-4">
                      {art.titulo}
                    </Link>
                  </h3>
                  <p className="mt-1 text-base leading-relaxed text-suave">{art.resumen}</p>
                  <Link href={`/blog/${art.slug}`} className="inline-flex min-h-11 items-center text-base font-semibold text-acento underline underline-offset-4" aria-label={`Leer artículo: ${art.titulo}`}>
                    Leer artículo
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </EditableSection>

      <SectionEditModal
        clave="blog_preview"
        title="Editar encabezado del blog — Inicio"
        value={blog_preview}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(v) => updateConfig('blog_preview', v)}
      >
        {(draft, setDraft) => (
          <div className="space-y-5">
            <Field label="Texto pequeño sobre el título">
              <Input value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
            </Field>
            <Field label="Título">
              <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
            </Field>
            <Field label="Subtítulo">
              <Input value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
            </Field>
          </div>
        )}
      </SectionEditModal>
    </>
  )
}
