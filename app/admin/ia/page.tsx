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
    <div className="px-6 pb-16 pt-8">
      <div className="mb-8 border-b border-border pb-6">
        <p className="font-cinzel text-xs uppercase tracking-[0.3em] text-gold/50">Panel de administración</p>
        <h1 className="mt-1 font-cinzel text-3xl font-bold uppercase tracking-wider text-gold">Bandeja IA</h1>
        <p className="mt-2 max-w-2xl text-sm text-text-muted">
          Correos recibidos y la clasificación que propone la IA. Nada se da por válido hasta que usted lo revisa.
        </p>
      </div>
      {error ? (
        <p role="alert" className="py-16 text-center text-red-400">No se pudieron cargar los mensajes. Recargue la página.</p>
      ) : (
        <>
          {mensajes.data?.length === LIMITE && (
            <p className="mb-4 text-xs text-text-muted">Se muestran los {LIMITE} mensajes más recientes.</p>
          )}
          <BandejaIA mensajes={mensajes.data ?? []} areas={areas.data ?? []} />
        </>
      )}
    </div>
  )
}
