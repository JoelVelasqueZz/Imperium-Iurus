'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { Briefcase, CalendarDays, ChevronDown, LayoutDashboard, LogOut, MessageCircle, PencilLine, Shield, User } from 'lucide-react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { useEditMode } from '@/components/providers/EditModeProvider'

export default function NavAuthButton({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const router      = useRouter()
  const supabase    = createSupabaseBrowserClient()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { isAdmin, rolCrm, editMode, toggleEditMode } = useEditMode()

  // undefined = cargando | null = no logueado | User = logueado
  const [user, setUser] = useState<SupabaseUser | null | undefined>(undefined)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user ?? null))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!open) return
    function onOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [open])

  async function cerrarSesion() {
    setOpen(false)
    onNavigate?.()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  // Sin renderizar nada mientras carga para evitar layout shift
  if (user === undefined) return null

  // ── No logueado ────────────────────────────────────────────────
  if (!user) {
    return (
      <Link
        href="/login"
        onClick={onNavigate}
        className={mobile
          ? 'flex min-h-12 items-center border-b border-linea py-3 font-inter text-lg font-medium text-texto'
          : 'flex min-h-11 items-center px-2 font-inter text-sm font-medium text-texto transition-colors hover:text-gold-bright'}
      >
        Iniciar sesión
      </Link>
    )
  }

  // ── Logueado ───────────────────────────────────────────────────
  const firstName = ((user.user_metadata?.full_name as string) ?? '').split(' ')[0]
                 || user.email?.split('@')[0]
                 || 'Mi cuenta'
  const avatar = user.user_metadata?.avatar_url as string | undefined
  const isGoogleUser = user.app_metadata?.provider === 'google' || user.app_metadata?.providers?.includes('google')

  const cerrar = () => { setOpen(false); onNavigate?.() }
  const fila = mobile
    ? 'flex min-h-12 w-full items-center gap-3 text-left font-inter text-base font-medium text-texto'
    : 'flex min-h-11 w-full items-center gap-3 px-4 text-left font-inter text-sm font-medium text-texto transition-colors hover:bg-texto/10'

  const retrato = avatar ? (
    <Image src={avatar} alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
  ) : (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linea text-texto">
      <User size={16} aria-hidden="true" />
    </span>
  )

  const opciones = (
    <>
      {!isAdmin && (
        <Link href="/chat" onClick={cerrar} className={fila}>
          <MessageCircle size={18} aria-hidden="true" /> Chat con su abogado
        </Link>
      )}
      <Link href="/mis-citas" onClick={cerrar} className={fila}>
        <CalendarDays size={18} aria-hidden="true" /> Mis citas
      </Link>
      {!isAdmin && !isGoogleUser && (
        <Link href="/cuenta/seguridad" onClick={cerrar} className={fila}>
          <Shield size={18} aria-hidden="true" /> Seguridad (2FA)
        </Link>
      )}
      {rolCrm && (
        <Link href="/admin/crm" onClick={cerrar} className={fila}>
          <Briefcase size={18} aria-hidden="true" /> CRM
        </Link>
      )}
      {isAdmin && (
        <>
          <Link href="/admin/agenda" onClick={cerrar} className={fila}>
            <LayoutDashboard size={18} aria-hidden="true" /> Panel admin
          </Link>
          <button type="button" aria-pressed={editMode} onClick={() => { toggleEditMode(); cerrar() }} className={fila}>
            <PencilLine size={18} aria-hidden="true" /> {editMode ? 'Salir del modo edición' : 'Modo edición'}
          </button>
        </>
      )}
      <button type="button" onClick={cerrarSesion} className={`${fila} ${mobile ? '' : 'border-t border-linea'}`}>
        <LogOut size={18} aria-hidden="true" /> Cerrar sesión
      </button>
    </>
  )

  if (mobile) {
    return (
      <div className="border-b border-linea py-3">
        <p className="flex min-h-11 items-center gap-3 font-inter text-base font-semibold text-texto">{retrato}{firstName}</p>
        {opciones}
      </div>
    )
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 rounded-md px-2 font-inter text-sm font-medium text-texto transition-colors hover:bg-texto/10"
      >
        {retrato}
        <span className="max-w-[8rem] truncate">{firstName}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-60 animate-aparecer overflow-hidden rounded-[10px] border border-linea bg-panel py-1">
          {opciones}
        </div>
      )}
    </div>
  )
}
