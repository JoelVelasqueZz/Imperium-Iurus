import { Suspense } from 'react'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import { COLUMNAS_MENSAJE, type MensajeProcesado } from '@/lib/ia'
import { supabase } from '@/lib/supabase'
import BandejaIA, { type AreaOpcion } from './BandejaIA'

export const dynamic = 'force-dynamic'

const LIMITE = 300

export default async function AdminIAPage() {
  const [mensajes, areas] = await Promise.all([
    supabase.from('mensajes_procesados').select(COLUMNAS_MENSAJE).order('recibido_at', { ascending: false })
      .limit(LIMITE).returns<MensajeProcesado[]>(),
    supabase.from('areas_practica').select('id, nombre').order('numero').returns<AreaOpcion[]>(),
  ])
  const error = mensajes.error ?? areas.error
  if (error) console.error('[admin/ia]', error)

  return (
    <Pantalla>
      <Cabecera
        titulo="Bandeja IA"
        descripcion="Correos recibidos y la clasificación que propone la IA. Nada se da por válido hasta que usted lo revisa."
      />
      {error ? <ErrorCarga que="los correos" /> : (
        <>
          {mensajes.data?.length === LIMITE && (
            <p className="mb-4 text-base text-suave">Se muestran los {LIMITE} correos más recientes.</p>
          )}
          <Suspense><BandejaIA mensajes={mensajes.data ?? []} areas={areas.data ?? []} /></Suspense>
        </>
      )}
    </Pantalla>
  )
}
