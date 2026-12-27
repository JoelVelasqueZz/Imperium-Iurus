import {
  BadgeCheck,
  Building2,
  FileSearch,
  Gavel,
  Landmark,
  Laptop,
  Lock,
  MapPin,
  Newspaper,
  Scale,
  ShieldCheck,
  Siren,
  Sparkles,
  User,
  Users,
} from 'lucide-react'

// ─── Identidad ─────────────────────────────────────────────────────

export const BRAND = {
  name: 'IMPERIUM IURIS',
  tagline: 'Defensa Penal Estratégica de Alto Nivel',
  slogan: 'El derecho se convierte en poder',
  location: 'Guayaquil · Ecuador · Cobertura Nacional',
}

export const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/servicios', label: 'Servicios' },
  { href: '/agenda', label: 'Agenda' },
  { href: '/blog', label: 'Blog' },
  { href: '/contacto', label: 'Contacto' },
]

// ─── Bloque de confianza ──────────────────────────────────────────────────────

export const trustCards = [
  {
    icon: Scale,
    title: '+15 años de experiencia en litigación penal estratégica',
    body: 'Defendemos personas, empresarios, compañías y funcionarios frente a investigaciones penales complejas.',
    sub: 'Experiencia en delitos económicos, patrimoniales, corporativos y criminalidad organizada.',
  },
  {
    icon: Gavel,
    title: 'Casos complejos de alto impacto jurídico y patrimonial',
    body: 'Lavado de activos · Corrupción · Fraude · Delitos financieros · Criminalidad organizada · Delitos societarios',
    sub: 'Diseñamos estrategias donde otros solo reaccionan.',
  },
  {
    icon: Lock,
    title: 'Reserva total en asuntos sensibles',
    body: 'Protegemos la información, reputación y seguridad de nuestros clientes mediante protocolos estrictos.',
    sub: 'Discreción absoluta antes, durante y después del proceso.',
  },
  {
    icon: MapPin,
    title: 'Sede en Guayaquil | Cobertura en todo Ecuador',
    body: 'Guayaquil · Quito · Cuenca · Manta · Machala · Santo Domingo · Ambato · y más jurisdicciones.',
    sub: 'Respuesta jurídica inmediata donde el cliente lo necesite.',
  },
  {
    icon: Users,
    title: 'Defensa respaldada por especialistas multidisciplinarios',
    body: 'Penalistas · Constitucionalistas · Tributaristas · Criminalistas · Auditores forenses · Analistas financieros',
    sub: 'Cada caso requiere más que abogados.',
  },
  {
    icon: ShieldCheck,
    title: 'Prevención legal + defensa inmediata',
    body: 'Compliance penal · Investigaciones internas · Prevención corporativa · Defensa procesal · Litigación penal',
    sub: 'Prevención inteligente. Defensa contundente.',
  },
]

// ─── Áreas de práctica ────────────────────────────────────────────────────────

export const serviceBlocks = [
  {
    id: 'personas',
    icon: User,
    title: 'Personas Naturales',
    headline: 'Protección inmediata cuando tu libertad está en riesgo',
    desc: 'Defendemos a personas que enfrentan investigaciones, detenciones o procesos penales.',
    services: [
      'Detenciones en flagrancia',
      'Audiencias de formulación de cargos',
      'Prisión preventiva',
      'Habeas corpus',
      'Recursos constitucionales',
      'Delitos patrimoniales',
      'Delitos informáticos',
      'Medidas cautelares',
    ],
    impact: 'Actuamos desde el primer minuto para proteger tus derechos.',
  },
  {
    id: 'empresas',
    icon: Building2,
    title: 'Empresas',
    headline: 'Protección penal corporativa y empresarial',
    desc: 'Asesoramos empresas y directivos frente a riesgos penales de operaciones financieras.',
    services: [
      'Compliance penal corporativo',
      'Investigaciones internas',
      'Fraude corporativo',
      'Lavado de activos',
      'Delitos tributarios',
      'Riesgos societarios',
      'Delitos aduaneros',
      'Protección de directivos',
    ],
    impact: 'Prevenimos crisis penales antes de que destruyan empresas.',
  },
  {
    id: 'funcionarios',
    icon: Landmark,
    title: 'Funcionarios Públicos',
    headline: 'Defensa técnica frente a investigaciones estatales',
    desc: 'Defendemos a funcionarios y exfuncionarios frente a investigaciones de administración pública.',
    services: [
      'Peculado',
      'Concusión',
      'Cohecho',
      'Enriquecimiento ilícito',
      'Tráfico de influencias',
      'Contratación pública',
      'Defensa ante Contraloría',
      'Defensa ante Fiscalía',
    ],
    impact: 'Defensa estratégica frente al poder punitivo del Estado.',
  },
  {
    id: 'mediaticos',
    icon: Newspaper,
    title: 'Casos de Alta Exposición Mediática',
    headline: 'Protección legal y reputacional en crisis públicas',
    desc: 'Intervenimos en casos donde el riesgo jurídico viene con presión mediática y daño reputacional.',
    services: [
      'Gestión de crisis reputacional',
      'Estrategia legal frente a medios',
      'Casos de alta visibilidad pública',
      'Protección de imagen corporativa',
      'Comunicación estratégica',
      'Manejo preventivo de crisis',
    ],
    impact: 'Defendemos tu caso y protegemos tu reputación.',
  },
]

// ─── Diferencial ──────────────────────────────────────────────────────────────

export const differentialItems = [
  {
    icon: FileSearch,
    title: 'Diagnóstico Estratégico Inmediato',
    text: 'Analizamos riesgo penal, exposición patrimonial, impacto empresarial y consecuencias reputacionales.',
    impact: 'Cada minuto sin estrategia aumenta el riesgo.',
  },
  {
    icon: Users,
    title: 'Defensa Multidisciplinaria',
    text: 'Integramos penal, constitucional, compliance, auditoría forense, criminalística y análisis financiero.',
    impact: 'Casos complejos requieren múltiples especialistas.',
  },
  {
    icon: Lock,
    title: 'Máxima Confidencialidad',
    text: 'Aplicamos protocolos para proteger información sensible, documentos, patrimonio y privacidad.',
    impact: 'Su caso permanece donde debe estar: protegido.',
  },
  {
    icon: Scale,
    title: 'Litigación de Alto Impacto',
    text: 'Representamos casos de lavado de activos, delincuencia organizada, fraude y delitos financieros.',
    impact: 'Defendemos donde las consecuencias son más severas.',
  },
  {
    icon: BadgeCheck,
    title: 'Protección Reputacional',
    text: 'Trabajamos estrategias paralelas de contención para imagen pública, empresa y carrera profesional.',
    impact: 'Defendemos su nombre, no solo su expediente.',
  },
  {
    icon: Laptop,
    title: 'Tecnología Legal Avanzada',
    text: 'Usamos análisis documental, gestión segura de expedientes, monitoreo y organización de evidencia digital.',
    impact: 'Tecnología aplicada para responder más rápido y mejor.',
  },
]

// ─── Filosofía — Nosotros ─────────────────────────────────────────────────────

export const philosophyPillars = [
  { roman: 'I', title: 'Prevención', text: 'Anticipamos riesgos antes de que escalen.' },
  { roman: 'II', title: 'Estrategia', text: 'Cada caso requiere una ruta legal diseñada a medida.' },
  { roman: 'III', title: 'Confidencialidad', text: 'Protegemos información sensible con absoluta reserva.' },
  { roman: 'IV', title: 'Resultados', text: 'Nos enfocamos en soluciones concretas y sostenibles.' },
]

// ─── Tipos de consulta (formulario) ──────────────────────────────────────────

export const contactTypes = [
  { value: 'personal', label: 'Consulta personal', icon: User },
  { value: 'empresarial', label: 'Consulta empresarial', icon: Building2 },
  { value: 'funcionario', label: 'Funcionario público', icon: Landmark },
  { value: 'urgencia', label: 'Urgencia penal', icon: Siren },
  { value: 'otro', label: 'Otro asunto', icon: Sparkles },
]
