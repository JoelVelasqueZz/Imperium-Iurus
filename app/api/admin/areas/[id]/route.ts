import { type NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/admin-auth'
import { areaEditarSchema, errorCatalogo, idSchema, invalidarCatalogo } from '@/lib/catalogo-admin'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: 'Área no encontrada' }, { status: 404 })

  const parsed = areaEditarSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Datos inválidos' }, { status: 422 })

  const { data, error } = await supabase.from('areas_practica').update(parsed.data).eq('id', id).select('id')
  if (error) return errorCatalogo('admin/areas PATCH', error, 'Error al actualizar el área.')
  if (!data?.length) return NextResponse.json({ error: 'Área no encontrada' }, { status: 404 })

  invalidarCatalogo()
  return NextResponse.json({ success: true })
}
