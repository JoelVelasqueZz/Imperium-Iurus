import { redirect } from 'next/navigation'

/** «Usuarios» se unió a «Personal»: los enlaces antiguos llevan a la lista única. */
export default function UsuariosPage() {
  redirect('/admin/crm/personal')
}
