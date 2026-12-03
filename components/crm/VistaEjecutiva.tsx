import DonaFases from '@/components/crm/DonaFases'
import { CasosPorMateria, OtrasMaterias } from '@/components/crm/MateriasActivas'
import { TARJETA_EJECUTIVA } from '@/components/crm/estilos'
import { fasesAbiertas, materiasActivas, type CasoActivo } from '@/lib/crm/tablero-vista'

// Vista ejecutiva del tablero (solo Dirección y Coordinación; la página la monta según `veVistaEjecutiva`).

type Props = {
  /** null: hay más casos activos que el tope y no se muestran números. */
  activos: CasoActivo[] | null
  tope: number
  casosPorEstado: { estado: string; total: number }[]
  cerradosMes: number
  descartadosMes: number
}

export default function VistaEjecutiva({ activos, tope, casosPorEstado, cerradosMes, descartadosMes }: Props) {
  const materias = activos ? materiasActivas(activos) : null
  const fases = fasesAbiertas(casosPorEstado)
  const hayOtras = !!materias && materias.otras.length > 0

  return (
    <section aria-labelledby="titulo-ejecutiva" className="min-w-0 space-y-4">
      <h2 id="titulo-ejecutiva" className="font-cinzel text-lg font-semibold text-[#D4B25F]">Vista ejecutiva</h2>

      {materias ? (
        <CasosPorMateria r={materias} />
      ) : (
        <p className={`${TARJETA_EJECUTIVA} font-montserrat text-sm text-[#C3CAD8]`}>Hay más de {tope} casos activos; estos números no se muestran.</p>
      )}

      <div className={hayOtras ? 'grid gap-6 lg:grid-cols-5' : ''}>
        {hayOtras && <OtrasMaterias materias={materias.otras} total={materias.totalOtras} className="lg:col-span-3" />}
        <DonaFases
          total={fases.total}
          fases={fases.fases}
          cerradosMes={cerradosMes}
          descartadosMes={descartadosMes}
          className={hayOtras ? 'lg:col-span-2' : ''}
        />
      </div>
    </section>
  )
}
