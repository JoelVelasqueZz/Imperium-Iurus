import { notFound, redirect } from 'next/navigation'
import { uuidSchema } from '@/lib/crm/schemas'

export const dynamic = 'force-dynamic'

/** La edición de los datos profesionales está ahora en la propia pestaña de la ficha. */
export default async function EditarFichaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!uuidSchema.safeParse(id).success) notFound()
  redirect(`/admin/crm/personal/${id}?tab=profesional`)
}
