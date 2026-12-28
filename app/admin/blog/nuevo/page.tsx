'use client'

import ArticuloEditor, { guardarArticulo, type ArticuloForm } from '@/components/admin/ArticuloEditor'

const VACIO: ArticuloForm = {
  titulo: '', slug: '', categoria: '', resumen: '', contenido: '', tiempo_lectura: '5 min', publicado: false,
}

export default function NuevoArticuloPage() {
  return <ArticuloEditor titulo="Nuevo artículo" initial={VACIO} nuevo enviar={(form) => guardarArticulo('/api/admin/articulos', 'POST', form)} />
}
