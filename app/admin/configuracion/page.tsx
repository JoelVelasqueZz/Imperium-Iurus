import { getFreshSiteConfig } from '@/lib/config'
import ConfiguracionAdmin from './ConfiguracionAdmin'

export const dynamic = 'force-dynamic'

export default async function ConfiguracionPage() {
  const config = await getFreshSiteConfig()
  return <ConfiguracionAdmin initialConfig={config} />
}
