// Generador propio de libros de Excel (.xlsx) para las exportaciones de Reportes. Sin dependencias: el ZIP
// se arma a mano (deflateRawSync de node:zlib y un CRC32 propio) con las partes mínimas de SpreadsheetML.
//
//   - Textos como `inlineStr` (sin sharedStrings): nunca se evalúan como fórmula y ninguna celda lleva fórmula,
//     así que no hace falta la protección contra fórmulas que tenía el CSV.
//   - XML escapado y sin los caracteres de control que XML 1.0 no admite.
//   - Fechas como fecha real de Excel (número de serie) en hora de America/Guayaquil.
//   - Diseño común: marca, título, 3 líneas de datos (unidas a lo ancho de la tabla), fila vacía, encabezado
//     oscuro con autofiltro, filas alternas, panel inmovilizado y anchos según el contenido.
// Solo depende de node:zlib: se prueba fuera del proyecto con Node.
import { deflateRawSync } from 'node:zlib'

const ZONA = 'America/Guayaquil'

/** `duracion`: el valor llega en HORAS y se guarda como fracción de día (horas / 24) con formato [h]:mm. */
export type TipoCelda = 'texto' | 'entero' | 'decimal' | 'porcentaje' | 'fecha' | 'fechaHora' | 'duracion'

export type ColumnaLibro = {
  titulo: string
  tipo: TipoCelda
  /** Ancho fijo en caracteres; si falta: el mayor entre el dato más largo y el encabezado + 3 (10 a 45; fechas, 17). */
  ancho?: number
  /** Números con signo (+3, −2): la columna «Diferencia». */
  signo?: boolean
}

/** Vacío = celda vacía. Un texto en una columna numérica se escribe como texto («Sin límite»). */
export type ValorSimple = string | number | Date | null | undefined
/** Tipo propio de una celda, distinto al de su columna (los indicadores mezclan cantidades, % y horas). */
export type ValorCelda = ValorSimple | { valor: ValorSimple; tipo: TipoCelda }
export type FilaLibro = ValorCelda[] | { seccion: string }

export type DefinicionLibro = {
  /** Nombre corto de la hoja: «Solicitudes», «Indicadores», «Equipo». */
  hoja: string
  titulo: string
  /** Líneas 3 a 5: [etiqueta, valor]. */
  meta: [string, string][]
  columnas: ColumnaLibro[]
  filas: FilaLibro[]
  /** Fila Total en negrita con borde superior (fuera del autofiltro). */
  filaTotal?: ValorCelda[]
  /** Segunda hoja opcional (con sus propios título, columnas y filas). */
  extra?: Omit<DefinicionLibro, 'extra'>
}

const FILA_ENCABEZADO = 7

// ─── Utilidades ─────────────────────────────────────────────────────────────

/** Quita lo que XML 1.0 no admite (controles, U+FFFE/U+FFFF, sustitutos sueltos) y escapa el resto. */
export function escaparXml(t: string): string {
  return t
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** 1 → A, 27 → AA. */
export function letraColumna(n: number): string {
  let s = ''
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s
  return s
}

const TABLA_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export function crc32(datos: Uint8Array): number {
  let c = 0xFFFFFFFF
  for (let i = 0; i < datos.length; i++) c = TABLA_CRC[(c ^ datos[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

const BASE_EXCEL = Date.UTC(1899, 11, 30)
const partesGye = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

/**
 * Número de serie de Excel. `fecha`: YYYY-MM-DD (día entero). `fechaHora`: un instante (ISO o Date), con la
 * hora de reloj de Guayaquil. null si el valor no es una fecha válida.
 */
export function serialExcel(valor: string | Date, tipo: 'fecha' | 'fechaHora'): number | null {
  if (tipo === 'fecha' && typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [y, m, d] = valor.split('-').map(Number)
    return (Date.UTC(y, m - 1, d) - BASE_EXCEL) / 86_400_000
  }
  const instante = valor instanceof Date ? valor : new Date(valor)
  if (Number.isNaN(instante.getTime())) return null
  const p = partesGye.formatToParts(instante)
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0)
  const utc = Date.UTC(g('year'), g('month') - 1, g('day'), tipo === 'fecha' ? 0 : g('hour'), tipo === 'fecha' ? 0 : g('minute'), tipo === 'fecha' ? 0 : g('second'))
  return Math.round(((utc - BASE_EXCEL) / 86_400_000) * 1e8) / 1e8
}

// ─── Estilos ────────────────────────────────────────────────────────────────

const FUENTES = [
  '<font><sz val="11"/><color rgb="FF1E2A3E"/><name val="Calibri"/><family val="2"/></font>',
  '<font><b/><sz val="11"/><color rgb="FFA8862F"/><name val="Calibri"/><family val="2"/></font>',
  '<font><b/><sz val="14"/><color rgb="FF1E2A3E"/><name val="Calibri"/><family val="2"/></font>',
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>',
  '<font><b/><sz val="11"/><color rgb="FF1E2A3E"/><name val="Calibri"/><family val="2"/></font>',
]
const F = { base: 0, marca: 1, titulo: 2, encabezado: 3, negrita: 4 }

const solido = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`
const RELLENOS = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', solido('1E2A3E'), solido('F4F6F9'), solido('E9EDF3')]
const R = { ninguno: 0, encabezado: 2, alterna: 3, seccion: 4 }

const lado = (nombre: string, color: string) => `<${nombre} style="thin"><color rgb="FF${color}"/></${nombre}>`
const BORDES = [
  '<border><left/><right/><top/><bottom/><diagonal/></border>',
  `<border>${lado('left', 'D9DEE7')}${lado('right', 'D9DEE7')}${lado('top', 'D9DEE7')}${lado('bottom', 'D9DEE7')}<diagonal/></border>`,
  `<border>${lado('left', 'D9DEE7')}${lado('right', 'D9DEE7')}${lado('top', '1E2A3E')}${lado('bottom', 'D9DEE7')}<diagonal/></border>`,
]
const B = { ninguno: 0, fino: 1, total: 2 }

/** Formatos de número: integrados (0, 0.00, 0%) y propios desde el 164. */
const FORMATO: Record<TipoCelda, string | number> = { texto: 0, entero: 1, decimal: 2, porcentaje: 9, fecha: 'dd/mm/yyyy', fechaHora: 'dd/mm/yyyy hh:mm', duracion: '[h]:mm' }
const FORMATO_SIGNO: Partial<Record<TipoCelda, string>> = { entero: '+0;-0;0', decimal: '+0.00;-0.00;0.00', porcentaje: '+0%;-0%;0%' }
/**
 * Duración con signo: Excel (sistema de 1900) muestra «####» con horas negativas aunque el formato tenga sección
 * negativa. Por eso se guarda el valor ABSOLUTO y el signo va en el formato de cada celda.
 */
const DURACION_POSITIVA = '+[h]:mm'
const DURACION_NEGATIVA = '-[h]:mm'
const DURACION_CERO = '0:00'

/** Horas → fracción de día, redondeada al minuto (26,5 h → 1,104166…). */
export const diasDeHoras = (horas: number) => Math.round(horas * 60) / 1440

type Estilo = { fuente: number; relleno: number; borde: number; formato: string | number; ajustar?: boolean; derecha?: boolean; centrado?: boolean }

class Estilos {
  private xfs: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']
  private indice = new Map<string, number>()
  private propios = new Map<string, number>()

  id(e: Estilo): number {
    const clave = JSON.stringify(e)
    const previo = this.indice.get(clave)
    if (previo !== undefined) return previo
    let numFmt = typeof e.formato === 'number' ? e.formato : this.propios.get(e.formato)
    if (numFmt === undefined) {
      numFmt = 164 + this.propios.size
      this.propios.set(e.formato as string, numFmt)
    }
    const alineacion = e.ajustar || e.derecha || e.centrado
      ? `<alignment${e.derecha ? ' horizontal="right"' : ''} vertical="center"${e.ajustar ? ' wrapText="1"' : ''}/>`
      : ''
    const xf = `<xf numFmtId="${numFmt}" fontId="${e.fuente}" fillId="${e.relleno}" borderId="${e.borde}" xfId="0"`
      + `${numFmt ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1"${alineacion ? ` applyAlignment="1">${alineacion}</xf>` : '/>'}`
    this.xfs.push(xf)
    this.indice.set(clave, this.xfs.length - 1)
    return this.xfs.length - 1
  }

  xml(): string {
    const formatos = [...this.propios.entries()].map(([codigo, id]) => `<numFmt numFmtId="${id}" formatCode="${escaparXml(codigo)}"/>`)
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + (formatos.length ? `<numFmts count="${formatos.length}">${formatos.join('')}</numFmts>` : '')
      + `<fonts count="${FUENTES.length}">${FUENTES.join('')}</fonts>`
      + `<fills count="${RELLENOS.length}">${RELLENOS.join('')}</fills>`
      + `<borders count="${BORDES.length}">${BORDES.join('')}</borders>`
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + `<cellXfs count="${this.xfs.length}">${this.xfs.join('')}</cellXfs>`
      + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
      + '</styleSheet>'
  }
}

// ─── Hoja ───────────────────────────────────────────────────────────────────

const ANCHO_MIN = 10
const ANCHO_MAX = 45
const ANCHO_FECHA = 17
/** Margen del dato más largo y espacio de la flecha del autofiltro junto al encabezado, en caracteres. */
const MARGEN_DATO = 2
const MARGEN_FLECHA = 3

const esCompuesto = (v: ValorCelda): v is { valor: ValorSimple; tipo: TipoCelda } =>
  typeof v === 'object' && v !== null && !(v instanceof Date) && 'tipo' in v

/** Texto que Excel mostraría (para medir el ancho de la columna). */
function textoMostrado(valor: ValorSimple, tipo: TipoCelda, signo: boolean): string {
  if (valor === null || valor === undefined || valor === '') return ''
  if (typeof valor === 'string' && (tipo === 'texto' || !(tipo === 'fecha' || tipo === 'fechaHora'))) return valor
  if (tipo === 'fecha') return '00/00/0000'
  if (tipo === 'fechaHora') return '00/00/0000 00:00'
  const n = Number(valor)
  const minutos = Math.round(Math.abs(n) * 60)
  const s = tipo === 'porcentaje' ? `${Math.round(n * 100)}%`
    : tipo === 'decimal' ? n.toFixed(2)
      : tipo === 'duracion' ? `${n < 0 ? '-' : ''}${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}`
        : String(Math.round(n))
  return signo && n > 0 ? `+${s}` : s
}

function textoInline(ref: string, estilo: number, texto: string): string {
  return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(texto)}</t></is></c>`
}

const RUN = (color: string, texto: string) =>
  `<r><rPr><sz val="11"/><color rgb="FF${color}"/><rFont val="Calibri"/><family val="2"/></rPr><t xml:space="preserve">${escaparXml(texto)}</t></r>`

/** Etiqueta en #5B667A y valor en #1E2A3E, en una sola celda (la fila se une a lo ancho). */
function textoMeta(ref: string, estilo: number, etiqueta: string, valor: string): string {
  return `<c r="${ref}" s="${estilo}" t="inlineStr"><is>${RUN('5B667A', `${etiqueta}: `)}${RUN('1E2A3E', valor)}</is></c>`
}

/** Arma el .xlsx completo (un Buffer listo para responder). */
export function crearLibro(def: DefinicionLibro): Buffer {
  const est = new Estilos()
  const definiciones: DefinicionLibro[] = def.extra ? [def, def.extra] : [def]
  // Las hojas se arman antes que styles.xml: comparten los estilos.
  return empaquetarLibro(est, definiciones.map((d) => armarHoja(est, d)))
}

function armarHoja(est: Estilos, def: DefinicionLibro) {
  const n = def.columnas.length
  const ultima = letraColumna(n)
  const filasXml: string[] = []
  // Largo del dato más largo de cada columna (se va midiendo al escribir las celdas).
  const anchos = def.columnas.map(() => 0)

  // Cabecera: marca, título, meta y fila vacía.
  const sMarca = est.id({ fuente: F.marca, relleno: R.ninguno, borde: B.ninguno, formato: 0 })
  const sTitulo = est.id({ fuente: F.titulo, relleno: R.ninguno, borde: B.ninguno, formato: 0 })
  const sMeta = est.id({ fuente: F.base, relleno: R.ninguno, borde: B.ninguno, formato: 0 })
  filasXml.push(`<row r="1">${textoInline('A1', sMarca, 'IMPERIUM IURIS')}</row>`)
  filasXml.push(`<row r="2" ht="20" customHeight="1">${textoInline('A2', sTitulo, def.titulo)}</row>`)
  def.meta.slice(0, 3).forEach(([etiqueta, valor], i) => {
    filasXml.push(`<row r="${3 + i}">${textoMeta(`A${3 + i}`, sMeta, etiqueta, valor)}</row>`)
  })

  // Encabezado.
  const sEncabezado = est.id({ fuente: F.encabezado, relleno: R.encabezado, borde: B.fino, formato: 0, ajustar: true })
  filasXml.push(`<row r="${FILA_ENCABEZADO}" ht="30" customHeight="1">${def.columnas.map((c, i) => textoInline(`${letraColumna(i + 1)}${FILA_ENCABEZADO}`, sEncabezado, c.titulo)).join('')}</row>`)

  // Celdas de datos.
  const celda = (ref: string, v: ValorCelda, col: ColumnaLibro, fuente: number, relleno: number, borde: number, i: number): string => {
    const tipo = esCompuesto(v) ? v.tipo : col.tipo
    const valor = esCompuesto(v) ? v.valor : v
    const signo = !!col.signo && tipo !== 'texto'
    const medido = textoMostrado(valor, tipo, signo).length
    if (col.ancho === undefined && col.tipo !== 'fecha' && col.tipo !== 'fechaHora') anchos[i] = Math.max(anchos[i], medido)
    const numerica = tipo !== 'texto'
    if (valor === null || valor === undefined || valor === '') {
      return `<c r="${ref}" s="${est.id({ fuente, relleno, borde, formato: 0 })}"/>`
    }
    if (typeof valor === 'string' && !(tipo === 'fecha' || tipo === 'fechaHora')) {
      return textoInline(ref, est.id({ fuente, relleno, borde, formato: 0, derecha: numerica }), valor)
    }
    let numero: number | null
    if (tipo === 'fecha' || tipo === 'fechaHora') numero = serialExcel(valor as string | Date, tipo)
    else numero = typeof valor === 'number' && Number.isFinite(valor) ? (tipo === 'duracion' ? diasDeHoras(valor) : valor) : null
    if (numero !== null && tipo === 'duracion' && signo) {
      const formatoDuracion = numero > 0 ? DURACION_POSITIVA : numero < 0 ? DURACION_NEGATIVA : DURACION_CERO
      return `<c r="${ref}" s="${est.id({ fuente, relleno, borde, formato: formatoDuracion })}"><v>${Math.abs(numero)}</v></c>`
    }
    if (numero === null) return `<c r="${ref}" s="${est.id({ fuente, relleno, borde, formato: 0 })}"/>`
    const formato = (signo && FORMATO_SIGNO[tipo]) || FORMATO[tipo]
    return `<c r="${ref}" s="${est.id({ fuente, relleno, borde, formato })}"><v>${numero}</v></c>`
  }

  let r = FILA_ENCABEZADO
  let alterna = 0
  for (const fila of def.filas) {
    r++
    if (!Array.isArray(fila)) {
      const s = est.id({ fuente: F.negrita, relleno: R.seccion, borde: B.fino, formato: 0 })
      anchos[0] = Math.max(anchos[0], fila.seccion.length)
      const resto = def.columnas.slice(1).map((_, i) => `<c r="${letraColumna(i + 2)}${r}" s="${s}"/>`).join('')
      filasXml.push(`<row r="${r}">${textoInline(`A${r}`, s, fila.seccion)}${resto}</row>`)
      alterna = 0
      continue
    }
    const relleno = alterna % 2 === 1 ? R.alterna : R.ninguno
    alterna++
    filasXml.push(`<row r="${r}">${def.columnas.map((c, i) => celda(`${letraColumna(i + 1)}${r}`, fila[i], c, F.base, relleno, B.fino, i)).join('')}</row>`)
  }
  const ultimaDatos = r
  if (def.filaTotal) {
    r++
    filasXml.push(`<row r="${r}">${def.columnas.map((c, i) => celda(`${letraColumna(i + 1)}${r}`, def.filaTotal![i], c, F.negrita, R.ninguno, B.total, i)).join('')}</row>`)
  }

  const cols = def.columnas.map((c, i) => {
    // El mayor entre el dato más largo (con su margen) y el encabezado + 3, que deja sitio a la flecha del autofiltro.
    const ancho = c.ancho ?? (c.tipo === 'fecha' || c.tipo === 'fechaHora'
      ? ANCHO_FECHA
      : Math.min(ANCHO_MAX, Math.max(ANCHO_MIN, anchos[i] + MARGEN_DATO, c.titulo.length + MARGEN_FLECHA)))
    return `<col min="${i + 1}" max="${i + 1}" width="${ancho}" customWidth="1"/>`
  }).join('')
  const filtro = `A${FILA_ENCABEZADO}:${ultima}${ultimaDatos}`
  const uniones = n > 1 ? [1, 2, 3, 4, 5].map((f) => `<mergeCell ref="A${f}:${ultima}${f}"/>`) : []

  const hoja = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + `<dimension ref="A1:${ultima}${r}"/>`
    + '<sheetViews><sheetView workbookViewId="0">'
    + `<pane ySplit="${FILA_ENCABEZADO}" topLeftCell="A${FILA_ENCABEZADO + 1}" activePane="bottomLeft" state="frozen"/>`
    + `<selection pane="bottomLeft" activeCell="A${FILA_ENCABEZADO + 1}" sqref="A${FILA_ENCABEZADO + 1}"/>`
    + '</sheetView></sheetViews>'
    + '<sheetFormatPr defaultRowHeight="15"/>'
    + `<cols>${cols}</cols>`
    + `<sheetData>${filasXml.join('')}</sheetData>`
    + `<autoFilter ref="${filtro}"/>`
    + (uniones.length ? `<mergeCells count="${uniones.length}">${uniones.join('')}</mergeCells>` : '')
    + '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'
    + '</worksheet>'

  const nombre = escaparXml(def.hoja.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Hoja1')
  const rango = `$A$${FILA_ENCABEZADO}:$${ultima}$${ultimaDatos}`
  return { nombre, rango, xml: hoja }
}

function empaquetarLibro(est: Estilos, hojas: ReturnType<typeof armarHoja>[]): Buffer {
  const libro = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + `<sheets>${hojas.map((h, i) => `<sheet name="${h.nombre}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>`
    + `<definedNames>${hojas.map((h, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${h.nombre.replace(/'/g, "''")}'!${h.rango}</definedName>`).join('')}</definedNames>`
    + '</workbook>'

  return empaquetar([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '</Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '</Relationships>'],
    ['xl/workbook.xml', libro],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
      + `<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
      + '</Relationships>'],
    ['xl/styles.xml', est.xml()],
    ...hojas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, h.xml]),
  ])
}

// ─── ZIP ────────────────────────────────────────────────────────────────────

/** ZIP con compresión deflate (método 8) y nombres en UTF-8 (bit 11). */
export function empaquetar(archivos: [string, string][], fecha = new Date()): Buffer {
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | Math.floor(fecha.getSeconds() / 2)
  const dia = ((Math.max(1980, fecha.getFullYear()) - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate()
  const locales: Buffer[] = []
  const central: Buffer[] = []
  let desplazamiento = 0

  for (const [nombre, contenido] of archivos) {
    const datos = Buffer.from(contenido, 'utf8')
    const comprimido = deflateRawSync(datos)
    const crc = crc32(datos)
    const nombreBuf = Buffer.from(nombre, 'utf8')

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034B50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(8, 8)
    local.writeUInt16LE(hora, 10)
    local.writeUInt16LE(dia, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(comprimido.length, 18)
    local.writeUInt32LE(datos.length, 22)
    local.writeUInt16LE(nombreBuf.length, 26)
    local.writeUInt16LE(0, 28)
    locales.push(local, nombreBuf, comprimido)

    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014B50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x0800, 8)
    cd.writeUInt16LE(8, 10)
    cd.writeUInt16LE(hora, 12)
    cd.writeUInt16LE(dia, 14)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(comprimido.length, 20)
    cd.writeUInt32LE(datos.length, 24)
    cd.writeUInt16LE(nombreBuf.length, 28)
    cd.writeUInt16LE(0, 30)
    cd.writeUInt16LE(0, 32)
    cd.writeUInt16LE(0, 34)
    cd.writeUInt16LE(0, 36)
    cd.writeUInt32LE(0, 38)
    cd.writeUInt32LE(desplazamiento, 42)
    central.push(cd, nombreBuf)

    desplazamiento += local.length + nombreBuf.length + comprimido.length
  }

  const centralBuf = Buffer.concat(central)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054B50, 0)
  fin.writeUInt16LE(0, 4)
  fin.writeUInt16LE(0, 6)
  fin.writeUInt16LE(archivos.length, 8)
  fin.writeUInt16LE(archivos.length, 10)
  fin.writeUInt32LE(centralBuf.length, 12)
  fin.writeUInt32LE(desplazamiento, 16)
  fin.writeUInt16LE(0, 20)
  return Buffer.concat([...locales, centralBuf, fin])
}
