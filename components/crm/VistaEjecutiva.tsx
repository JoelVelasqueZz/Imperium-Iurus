import DonaFases from '@/components/crm/DonaFases'
import { CasosPorMateria } from '@/components/crm/MateriasActivas'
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

  return (
    <section aria-labelledby="titulo-ejecutiva" className="min-w-0 space-y-5 pt-2">
      <div className="flex items-center gap-4">
        <h2 id="titulo-ejecutiva" className="font-cinzel text-xl font-bold text-[color:var(--crm-dorado)]">Vista ejecutiva</h2>
        <span aria-hidden="true" className="h-px flex-1 bg-[var(--crm-borde)]" />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        {materias ? (
          <CasosPorMateria r={materias} />
        ) : (
          <p className={`${TARJETA_EJECUTIVA} font-montserrat text-sm text-[color:var(--crm-texto-2)]`}>Hay más de {tope} casos activos; estos números no se muestran.</p>
        )}
        <DonaFases total={fases.total} fases={fases.fases} cerradosMes={cerradosMes} descartadosMes={descartadosMes} />
      </div>
    </section>
  )
}
