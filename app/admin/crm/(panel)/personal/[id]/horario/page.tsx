import { notFound, redirect } from 'next/navigation'
import { uuidSchema } from '@/lib/crm/schemas'

/** El horario es ahora la pestaña «Horario y ausencias» de la ficha (la ficha decide quién la ve). */
export default async function HorarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!uuidSchema.safeParse(id).success) notFound()
  redirect(`/admin/crm/personal/${id}?tab=horario`)
}
