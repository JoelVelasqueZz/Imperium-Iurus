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
    return json.error ?? 'No se guardó. Intente de nuevo.'
  } catch {
    return 'No se guardó. Revise la conexión e intente de nuevo.'
  }
}
