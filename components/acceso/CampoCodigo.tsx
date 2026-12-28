import Campo from '@/components/ui/Campo'

/** Código de 6 dígitos: teclado numérico y autocompletado del teléfono. */
export default function CampoCodigo({ valor, onChange, error, autoFocus }: {
  valor: string
  onChange: (valor: string) => void
  error?: string
  autoFocus?: boolean
}) {
  return (
    <Campo etiqueta="Código de 6 dígitos" ayuda="Cambia cada 30 segundos." error={error}>
      {({ className, ...c }) => (
        <input
          {...c}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={valor}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
          required
          autoFocus={autoFocus}
          autoComplete="one-time-code"
          className={`${className} text-center font-mono !text-2xl tracking-[0.4em]`}
        />
      )}
    </Campo>
  )
}
