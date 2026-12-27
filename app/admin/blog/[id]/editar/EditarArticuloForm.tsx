'use client'

import ArticuloEditor, { guardarArticulo, type ArticuloForm } from '@/components/admin/ArticuloEditor'

export default function EditarArticuloForm({ id, initial }: { id: string; initial: ArticuloForm }) {
  return <ArticuloEditor titulo="Editar artículo" initial={initial} enviar={(form) => guardarArticulo(`/api/admin/articulos/${id}`, 'PATCH', form)} />
}
