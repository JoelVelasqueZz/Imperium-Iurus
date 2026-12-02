import { notFound, redirect } from 'next/navigation'
import { uuidSchema } from '@/lib/crm/schemas'

/** «Editar usuario» ahora son los datos de la cuenta, dentro de la ficha de Personal. */
export default async function EditarUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!uuidSchema.safeParse(id).success) notFound()
  redirect(`/admin/crm/personal/${id}/cuenta`)
}
