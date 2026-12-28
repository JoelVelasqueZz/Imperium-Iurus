// La lista está en layout.tsx. Esto solo se ve en escritorio, junto a ella.
export default function AdminChatsPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <p className="max-w-[36ch] text-center text-base text-suave">Elija una conversación de la lista para leerla y responder.</p>
    </div>
  )
}
