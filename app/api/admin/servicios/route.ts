import { type NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/admin-auth'
import { errorCatalogo, invalidarCatalogo, servicioNuevoSchema } from '@/lib/catalogo-admin'

export async function POST(request: NextRequest) {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const parsed = servicioNuevoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors }, { status: 422 })
  }

  const { orden, objeto_actuacion, ...datos } = parsed.data
  const { data, error } = await supabase
    .from('servicios')
    .insert({ ...datos, objeto_actuacion: objeto_actuacion || null, orden: orden ?? datos.numero })
    .select('id')
    .single()
  if (error) return errorCatalogo('admin/servicios POST', error, 'Error al crear el servicio.')

  invalidarCatalogo()
  return NextResponse.json({ success: true, data }, { status: 201 })
}
