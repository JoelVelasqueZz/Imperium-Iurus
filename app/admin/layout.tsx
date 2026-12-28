import { cookies } from 'next/headers'
import MarcoPanel from '@/components/admin/MarcoPanel'
import { COOKIE_TEMA } from '@/lib/tema'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // El tema se lee en el servidor para que el panel no parpadee al cargar.
  const claro = (await cookies()).get(COOKIE_TEMA)?.value === 'claro'
  return <MarcoPanel claroInicial={claro}>{children}</MarcoPanel>
}
