'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff, BellRing } from 'lucide-react'

type Status = 'checking' | 'unsupported' | 'off' | 'on' | 'denied'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const array = new Uint8Array(new ArrayBuffer(rawData.length))
  for (let i = 0; i < rawData.length; i++) {
    array[i] = rawData.charCodeAt(i)
  }
  return array
}

async function syncSubscription(subscription: PushSubscription): Promise<boolean> {
  const res = await fetch('/api/admin/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription.toJSON()),
  })
  return res.ok
}

export default function PushNotificationToggle({ className = '' }: { className?: string }) {
  const [status, setStatus] = useState<Status>('checking')
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    async function check() {
      if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        setStatus('unsupported')
        return
      }
      if (Notification.permission === 'denied') {
        setStatus('denied')
        return
      }
      try {
        const registration = await navigator.serviceWorker.getRegistration()
        const sub = await registration?.pushManager?.getSubscription()
        if (!sub) {
          setStatus('off')
          return
        }
        // El navegador ya tiene una suscripción, pero eso no garantiza que el
        // servidor la haya guardado (ej. si falló el guardado la primera vez).
        // Se reintenta guardar cada vez que carga la página, para autocorregir.
        const saved = await syncSubscription(sub)
        setStatus(saved ? 'on' : 'off')
      } catch (err) {
        console.error('[push] Error verificando suscripción existente:', err)
        setStatus('off')
      }
    }
    check()
  }, [])

  async function activar() {
    setFallo(false)
    try {
      const registration = await navigator.serviceWorker.register('/sw.js')
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setStatus('denied')
        return
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!publicKey) {
        console.error('[push] Falta NEXT_PUBLIC_VAPID_PUBLIC_KEY')
        setFallo(true)
        return
      }

      const existing = await registration.pushManager.getSubscription()
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      })

      const saved = await syncSubscription(subscription)
      if (!saved) throw new Error('No se pudo guardar la suscripción')
      setStatus('on')
    } catch (err) {
      console.error('[push] Error activando notificaciones:', err)
      setFallo(true)
    }
  }

  if (status === 'checking' || status === 'unsupported') return null

  if (status === 'on') {
    return <p className={className}><BellRing size={20} className="shrink-0" aria-hidden="true" /> Notificaciones activas</p>
  }

  if (status === 'denied') {
    return (
      <p className={`${className} !text-suave`}>
        <BellOff size={20} className="shrink-0" aria-hidden="true" /> Notificaciones bloqueadas en el navegador
      </p>
    )
  }

  return (
    <button type="button" onClick={activar} className={className}>
      <Bell size={20} className="shrink-0" aria-hidden="true" />
      {fallo ? 'No se activaron. Reintentar' : 'Activar notificaciones'}
    </button>
  )
}
