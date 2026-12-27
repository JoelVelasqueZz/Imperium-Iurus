// SERVER-ONLY — validaciones y helpers de las rutas /api/admin/areas y /api/admin/servicios.

import { z } from 'zod'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { supabaseErrorResponse } from '@/lib/api-errors'
import { CATALOGO_TAG } from '@/lib/catalogo'

const slug = z.string().min(3).max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const nombre = z.string().trim().min(3).max(150)
const numero = z.number().int().min(1).max(9999)
const orden = z.number().int().min(0).max(9999)
const objetoActuacion = z.string().trim().max(2000)
const servicioOfrecido = z.string().trim().min(1).max(4000)

export const idSchema = z.string().uuid()

export const areaNuevaSchema = z.object({
  nombre,
  slug,
  numero,
  orden: orden.optional(),
}).strict()

export const servicioNuevoSchema = z.object({
  area_id: z.string().uuid(),
  nombre,
  slug,
  numero,
  orden: orden.optional(),
  objeto_actuacion: objetoActuacion.nullish(),
  servicio_ofrecido: servicioOfrecido,
}).strict()

const hayCambios = (datos: Record<string, unknown>) => Object.values(datos).some((valor) => valor !== undefined)
const sinCambios = { message: 'No hay nada que actualizar' }

// Áreas: slug y numero no se editan porque identifican al registro.
export const areaEditarSchema = z.object({
  nombre: nombre.optional(),
  orden: orden.optional(),
  activo: z.boolean().optional(),
}).strict().refine(hayCambios, sinCambios)

// Servicios: se puede editar.
export const servicioEditarSchema = z.object({
  nombre: nombre.optional(),
  orden: orden.optional(),
  activo: z.boolean().optional(),
  objeto_actuacion: objetoActuacion.nullish(),
  servicio_ofrecido: servicioOfrecido.optional(),
}).strict().refine(hayCambios, sinCambios)

export function invalidarCatalogo() {
  revalidateTag(CATALOGO_TAG)
}

type ErrorBase = { code?: string; message: string }

// Traduce los errores de la base que el admin puede corregir; el resto va como error genérico.
export function errorCatalogo(contexto: string, error: ErrorBase, mensaje: string) {
  if (error.code === '23505') {
    return NextResponse.json({ error: 'Ya existe un registro con ese número o ese slug.' }, { status: 409 })
  }
  if (error.code === '23503') {
    return NextResponse.json({ error: 'El área indicada no existe.' }, { status: 422 })
  }
  if (error.code === '23514') {
    return NextResponse.json({ error: 'Algún dato no cumple las reglas de la base de datos.' }, { status: 422 })
  }
  return supabaseErrorResponse(contexto, error, mensaje)
}
