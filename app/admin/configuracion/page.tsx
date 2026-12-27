import { Suspense } from 'react'
import { getFreshSiteConfig } from '@/lib/config'
import { Pantalla } from '@/components/admin/ui/Cabecera'
import ConfiguracionAdmin from './ConfiguracionAdmin'

export const dynamic = 'force-dynamic'

export default async function ConfiguracionPage() {
  const config = await getFreshSiteConfig()
  return (
    <Pantalla>
      <Suspense><ConfiguracionAdmin initialConfig={config} /></Suspense>
    </Pantalla>
  )
}
