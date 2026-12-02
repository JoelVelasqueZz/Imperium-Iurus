import PersonalLista from '@/components/crm/PersonalLista'
import { personalDePagina, puedeEditarFicha, puedeGestionarCuentas } from '@/lib/crm/permisos'
import { ROLES, ROL_LABEL } from '@/lib/crm/roles'

export const dynamic = 'force-dynamic'

/** Personal: lista única (antes «Personal» y «Usuarios»). Dirección y coordinación; Dirección además gestiona cuentas. */
export default async function PersonalPage({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const personal = await personalDePagina(['direccion', 'coordinacion'])
  const { aviso } = await searchParams
  return (
    <PersonalLista
      roles={ROLES.map((r) => ({ valor: r, etiqueta: ROL_LABEL[r] }))}
      miId={personal.id}
      gestionaCuentas={puedeGestionarCuentas(personal.rol)}
      puedeEditar={puedeEditarFicha(personal)}
      aviso={aviso === 'creado' ? 'creado' : undefined}
    />
  )
}
