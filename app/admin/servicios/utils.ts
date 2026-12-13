// El slug admite hasta 100 caracteres (lo exige la API).
export const MAX_SLUG = 100

export function slugify(texto: string) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_SLUG)
    .replace(/-+$/, '')
}

export function dosDigitos(n: number) {
  return String(n).padStart(2, '0')
}

// Devuelve null si todo salió bien, o el mensaje de error.
export async function enviar(url: string, metodo: 'POST' | 'PATCH', cuerpo: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
    if (res.ok) return null
    const json = await res.json().catch(() => ({}))
    return json.error ?? 'Error al guardar'
  } catch {
    return 'Error de conexión'
  }
}

export const inputClase =
  'w-full border border-border bg-card-bg px-3 py-2 text-sm text-text-light outline-none focus:border-gold'
export const botonPrimario =
  'border border-gold bg-gold px-5 py-2 font-montserrat text-xs font-bold uppercase tracking-widest text-primary hover:bg-gold/90 disabled:opacity-60'
export const botonSecundario =
  'border border-border px-5 py-2 font-montserrat text-xs uppercase tracking-widest text-text-muted hover:border-gold hover:text-gold disabled:opacity-60'
export const errorClase = 'border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-400'
