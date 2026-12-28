import { redirect } from 'next/navigation'

/** «Nuevo usuario» ahora es «Nuevo miembro» en Personal. */
export default function NuevoUsuarioPage() {
  redirect('/admin/crm/personal/nuevo')
}
