import { getConversaciones } from '@/lib/chats'
import MarcoChats from './MarcoChats'

export const dynamic = 'force-dynamic'

export default async function AdminChatsLayout({ children }: { children: React.ReactNode }) {
  return <MarcoChats conversaciones={await getConversaciones()}>{children}</MarcoChats>
}
