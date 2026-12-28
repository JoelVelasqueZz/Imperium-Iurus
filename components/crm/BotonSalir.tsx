'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'

export default function BotonSalir({ compacto = false }: { compacto?: boolean }) {
  const router = useRouter()

  async function salir() {
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={salir}
      className="focus-gold flex items-center gap-2 rounded-md min-h-11 px-3 font-inter text-base font-medium text-texto transition-colors hover:bg-peligro-fondo/20 hover:text-peligro"
    >
      <LogOut size={18} className="shrink-0" aria-hidden="true" />
      {compacto ? <span className="sr-only">Cerrar sesión</span> : <span>Salir</span>}
    </button>
  )
}
