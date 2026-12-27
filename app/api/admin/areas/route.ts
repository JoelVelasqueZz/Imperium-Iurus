import { type NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/admin-auth'
import { areaNuevaSchema, errorCatalogo, invalidarCatalogo } from '@/lib/catalogo-admin'

export async function POST(request: NextRequest) {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const parsed = areaNuevaSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors }, { status: 422 })
  }

  const { orden, ...datos } = parsed.data
  const { data, error } = await supabase
    .from('areas_practica')
    .insert({ ...datos, orden: orden ?? datos.numero })
    .select('id')
    .single()
  if (error) return errorCatalogo('admin/areas POST', error, 'Error al crear el área.')

  invalidarCatalogo()
  return NextResponse.json({ success: true, data }, { status: 201 })
}
