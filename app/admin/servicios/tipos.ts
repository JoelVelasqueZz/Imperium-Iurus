export type ServicioAdmin = {
  id: string
  area_id: string
  slug: string
  numero: number
  nombre: string
  objeto_actuacion: string | null
  servicio_ofrecido: string
  orden: number
  activo: boolean
}

export type AreaAdmin = {
  id: string
  slug: string
  numero: number
  nombre: string
  orden: number
  activo: boolean
  servicios: ServicioAdmin[]
}
