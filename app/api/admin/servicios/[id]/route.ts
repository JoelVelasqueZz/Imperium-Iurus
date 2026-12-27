import { type NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/admin-auth'
import { errorCatalogo, idSchema, invalidarCatalogo, servicioEditarSchema } from '@/lib/catalogo-admin'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })

  const parsed = servicioEditarSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Datos inválidos' }, { status: 422 })

  // objeto_actuacion vacío se guarda como null
  const { objeto_actuacion, ...resto } = parsed.data
  const cambios = objeto_actuacion === undefined ? resto : { ...resto, objeto_actuacion: objeto_actuacion || null }

  const { data, error } = await supabase.from('servicios').update(cambios).eq('id', id).select('id')
  if (error) return errorCatalogo('admin/servicios PATCH', error, 'Error al actualizar el servicio.')
  if (!data?.length) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })

  invalidarCatalogo()
  return NextResponse.json({ success: true })
}
