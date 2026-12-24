// SERVER-ONLY — importa lib/supabase que usa SUPABASE_SERVICE_ROLE_KEY.
// No importar este archivo desde client components.
// Los client components deben importar desde lib/config-utils.ts.

import { unstable_cache } from 'next/cache'
import { supabase } from './supabase'
import { CONFIG_DEFAULTS } from './config-utils'

export type {
  ContactoConfig,
  HorarioAtencionConfig,
  HorarioCitasConfig,
  FestivosConfig,
  HeroConfig,
  RedesSocialesConfig,
  AgendaPageConfig,
  ContactoPageConfig,
  BlogPageConfig,
  BlogPreviewConfig,
  NosotrosPageConfig,
  TrustBlockConfig,
  ServicesBlockConfig,
  UrgencyBlockConfig,
  DifferentialBlockConfig,
  FinalCtaConfig,
  TestimonialsBlockConfig,
  FooterConfig,
  PorQueBlockConfig,
  EquipoBlockConfig,
  MetodologiaBlockConfig,
  ConfidencialidadBlockConfig,
  CtaNosotrosConfig,
  ImagenesConfig,
  SiteConfig,
} from './config-utils'

export {
  CONFIG_DEFAULTS,
  buildWhatsAppUrl,
  generateSlots,
  isDateAvailable,
  isOfficeHours,
} from './config-utils'

export const CONFIG_CACHE_TAG = 'configuracion'

type ConfigRow = { clave: string; valor: any }

// Lanza si Supabase falla: unstable_cache no guarda errores, así un fallo
// puntual no deja los textos por defecto en caché.
async function fetchConfigRows(): Promise<ConfigRow[]> {
  const { data, error } = await supabase
    .from('configuracion')
    .select('clave, valor')

  if (error) throw new Error(`[config] ${error.message}`)
  return data ?? []
}

// La URL va en la clave para no mezclar la config de desarrollo y producción.
// El PATCH de /api/admin/configuracion invalida el tag; los 5 minutos cubren
// los cambios hechos directamente en Supabase.
const getCachedConfigRows = unstable_cache(
  fetchConfigRows,
  ['site-config', process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''],
  { tags: [CONFIG_CACHE_TAG], revalidate: 300 },
)

/** Config del sitio, en caché. Para el sitio público. */
export async function getSiteConfig() {
  return buildConfig(await getCachedConfigRows().catch(logAndUseDefaults))
}

/** Config leída directamente de Supabase. Para el panel admin, que la edita. */
export async function getFreshSiteConfig() {
  return buildConfig(await fetchConfigRows().catch(logAndUseDefaults))
}

function logAndUseDefaults(error: unknown): ConfigRow[] {
  console.error(error)
  return []
}

function buildConfig(rows: ConfigRow[]) {
  if (!rows.length) return CONFIG_DEFAULTS

  const map = Object.fromEntries(rows.map((r) => [r.clave, r.valor]))

  return {
    contacto:         { ...CONFIG_DEFAULTS.contacto,         ...(map['contacto']          ?? {}) },
    horario_atencion: { ...CONFIG_DEFAULTS.horario_atencion, ...(map['horario_atencion']  ?? {}) },
    horario_citas:    { ...CONFIG_DEFAULTS.horario_citas,    ...(map['horario_citas']     ?? {}) },
    festivos:         { ...CONFIG_DEFAULTS.festivos,         ...(map['festivos']          ?? {}) },
    hero:             { ...CONFIG_DEFAULTS.hero,             ...(map['hero']              ?? {}) },
    redes_sociales:   { ...CONFIG_DEFAULTS.redes_sociales,   ...(map['redes_sociales']    ?? {}) },
    agenda_page:      { ...CONFIG_DEFAULTS.agenda_page,      ...(map['agenda_page']       ?? {}) },
    contacto_page:    { ...CONFIG_DEFAULTS.contacto_page,    ...(map['contacto_page']     ?? {}) },
    blog_page:        { ...CONFIG_DEFAULTS.blog_page,        ...(map['blog_page']         ?? {}) },
    blog_preview:     { ...CONFIG_DEFAULTS.blog_preview,     ...(map['blog_preview']      ?? {}) },
    nosotros_page:    { ...CONFIG_DEFAULTS.nosotros_page,    ...(map['nosotros_page']     ?? {}) },
    trust_block:      { ...CONFIG_DEFAULTS.trust_block,      ...(map['trust_block']       ?? {}) },
    services_block:   { ...CONFIG_DEFAULTS.services_block,   ...(map['services_block']    ?? {}) },
    urgency_block:    { ...CONFIG_DEFAULTS.urgency_block,    ...(map['urgency_block']     ?? {}) },
    differential_block: { ...CONFIG_DEFAULTS.differential_block, ...(map['differential_block'] ?? {}) },
    final_cta:        { ...CONFIG_DEFAULTS.final_cta,        ...(map['final_cta']         ?? {}) },
    testimonials_block: { ...CONFIG_DEFAULTS.testimonials_block, ...(map['testimonials_block'] ?? {}) },
    footer:           { ...CONFIG_DEFAULTS.footer,           ...(map['footer']            ?? {}) },
    por_que_block:    { ...CONFIG_DEFAULTS.por_que_block,    ...(map['por_que_block']     ?? {}) },
    equipo_block:     { ...CONFIG_DEFAULTS.equipo_block,     ...(map['equipo_block']      ?? {}) },
    metodologia_block: { ...CONFIG_DEFAULTS.metodologia_block, ...(map['metodologia_block'] ?? {}) },
    confidencialidad_block: { ...CONFIG_DEFAULTS.confidencialidad_block, ...(map['confidencialidad_block'] ?? {}) },
    cta_nosotros:     { ...CONFIG_DEFAULTS.cta_nosotros,     ...(map['cta_nosotros']      ?? {}) },
    imagenes:         {
      ...CONFIG_DEFAULTS.imagenes,
      ...(map['imagenes'] ?? {}),
      servicios: { ...CONFIG_DEFAULTS.imagenes.servicios, ...(map['imagenes']?.servicios ?? {}) },
    },
  }
}
