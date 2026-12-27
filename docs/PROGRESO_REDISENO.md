# Progreso del rediseño

Rama `rediseno/interfaz`, creada desde `main` (d39aa88). Sin push, sin PR y sin desplegar.
Última actualización: 27 de diciembre de 2026.

## Etapas

| # | Etapa | Commit |
|---|---|---|
| 0 | Preparación: correos de citas apagables en desarrollo | `bc4e389` |
| 1 | Base visual, cabecera, portada y áreas de práctica | `e219f9c` |
| 2 | Resto de Inicio, pie y contacto urgente | `c21d438` |
| 3 | Ventanas del modo edición | `fd4f265` |
| 4 | Navegación del panel y redirección de `/admin` | `72cf0e1` |
| 5 | Agenda del panel: próximas y pasadas | `da49623` |
| 6 | Consultas y Testimonios | `fab40a2` |
| 7 | Chat de cliente y de panel | `af87164` |
| 8 | Configuración en tres temas | `e762786` |
| 9 | Blog, su editor y Servicios del panel | `0806105` |
| 10 | Servicios y Nosotros | `b3d03be` |
| 11 | Agenda y Contacto (y arreglo de la barra: `57d1bbd`) | `cbaa626` |
| 12 | WhatsApp y correo desde la configuración | `5429b1c` |
| 13 | Blog público, páginas legales y 404 | `10e0ea6` |
| 14 | Acceso, registro, seguridad y Mis citas (QR aparte: `421c77d`) | `b6796db` |
| 15 | Limpieza de restos (la documentación va en el commit de este archivo) | `f24e856` |
| 16 | Modo claro del panel | `2567579` |
| — | Corrección: menú separado del primer bloque | `ac88d44` |
| — | Corrección: Inicio con la estructura original | `a71ccb2` |

### Corrección de Inicio (después de la etapa 16)

El abogado quería conservar la estructura de Inicio; solo había que mejorar la lectura. Se restauró: orden original de las secciones, portada centrada con carrusel de tres fotos y entrada escalonada, tarjetas de Confianza y Urgencia, carrusel de Diferencial y cierre centrado. Se mantiene el bloque «¿En qué podemos ayudarte?» del rediseño. Esto anula las decisiones 3 (recorte) y 5 (subir Urgencia) del plan.

«Atención inmediata 24/7» y «Hablar con abogado ahora» abren una ventana con Llamar y WhatsApp; antes llevaban al formulario de contacto.

## Comprobado

- Tipos, lint y build sin errores.
- Páginas públicas a 320, 375, 430, 768 y 1366 px; panel y portal a 320, 375, 768 y 1366 px. Sin desplazamiento horizontal, contraste de 4,5 o más, letra de 14 px o más y áreas táctiles de 44 px.
- Título, descripción, dirección canónica y datos para Google iguales a los de antes. Servicios, Agenda, Blog y Contacto ganan su `h1`.
- Formularios de Agenda, Contacto, acceso y registro, con los envíos interceptados.
- Correos dibujados sin enviarlos.
- Alto a 375 px: Inicio de 12.583 a 8.346 px (tras la corrección), Servicios de 13.397 a 3.581 y Nosotros de 11.224 a 6.888. La meta de Inicio era de unos 6.600 px y no se alcanzó.

Las pantallas del panel y del portal se revisaron **con datos ficticios en una página temporal, ya borrada**. No se probaron con una sesión real.

## Pendiente: con sesión iniciada en local

- [ ] Modo edición: guardar un texto y una foto de verdad, recargar y ver que no se perdió nada.
- [ ] Panel: confirmar y cancelar una cita, cambiar una consulta, guardar cada tema de Configuración, crear y publicar un artículo.
- [ ] Modo claro: activarlo, recargar y ver que se mantiene.
- [ ] Chat con dos sesiones a la vez, y también sin conexión.
- [ ] Mis citas y verificación en dos pasos. En especial: activar, cancelar a la mitad y volver a activar; Supabase podría rechazar el segundo intento (ya pasaba antes del rediseño).
- [ ] Teclado y barras en un teléfono real, sobre todo iPhone.

## Pendiente: vigilar

- Al medir `/servicios` a 375 px con el equipo cargado salió una vez el error de React 418 (diferencia entre servidor y navegador). No se repitió en unas 100 cargas más de esa página. Causa sin determinar.

## Pendiente: decisiones y datos

- **Correo `.ec`:** ya no está en el código, pero sigue guardado en la base de producción. Hay que cambiarlo o vaciarlo en Configuración.
- **`VAPID_SUBJECT`** debe llevar un correo real en producción.
- **Foto de los artículos:** la base no tiene esa columna, así que no hay campo para subirla. Requiere una migración.
- **CRM (`pruebas/cliente`):** sin fusionar. Choques probables: `app/admin/layout.tsx` (ahora el marco está en `components/admin/MarcoPanel.tsx`), `AdminNav.tsx`, `CitasAdmin.tsx`, `app/admin/servicios/*`, `app/layout.tsx`, `NavAuthButton.tsx`, `EditModeProvider.tsx` y las rutas de citas y contacto. Cancelar una cita pedirá motivo y quién cancela; la ventana de confirmación deja sitio para ambos.

### Preguntas para el abogado

1. ¿Las tres personas de los testimonios autorizaron su publicación?
2. ¿Cuál es el correo real de contacto?
3. ¿Cuáles son las direcciones exactas de LinkedIn, Instagram y Facebook, si existen?
4. ¿0985222635 es el número oficial para llamadas y WhatsApp? ¿Alguien contesta llamadas las 24 horas?
5. ¿Las fotos son de la oficina real? Parecen generadas con IA. ¿Hay fotos reales? ¿Se retira mientras tanto la galería de Nosotros?
6. ¿Está confirmado «+15 años de experiencia»?
7. ¿Se atienden las 15 áreas del catálogo? ¿Debe ir primero la penal?
8. ¿«Ing. Fray», la firma del chat, es el nombre correcto?
9. Términos dice que el registro exige Google, y ya se puede con contraseña. ¿Quién corrige ese texto?
10. ¿Prefiere «tú» o «usted» en los textos del sitio? La interfaz nueva usa usted.

## Cómo revertir

- **Rojo:** en `app/globals.css`, cambiar `--peligro` y `--peligro-fondo` como indica el comentario.
- **Modo claro:** revertir el commit de la etapa 16.

## Para retomar

- Carpeta `Imperium-Iuris-Rediseno`. Su `.env.local` apunta a `imperium-iuris-dev` y tiene una clave de Resend inválida a propósito.
- Capturas en `docs/capturas/` (no se confirman). Abrir `antes-y-despues.html`.
