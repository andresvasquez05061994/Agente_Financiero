# Meridian — PRD y arquitectura (Fase 1)

## 1. Visión de producto

Meridian es un workspace consultivo de **costing, pricing, escenarios y tablas comerciales** para ingenieros financieros. Reemplaza hojas sueltas con plantillas versionadas por industria, motores de cálculo trazables y salidas presentables para clientes y ventas. No es un CRM: el núcleo es el modelo financiero, no el pipeline comercial.

## 2. Supuestos clave (configurables)

- Moneda de trabajo por defecto: USD (configurable por modelo).
- Volumen esperado y meses de contrato son inputs explícitos del modelo.
- En seguros US: loss cost / reaseguro / capital se modelan como estructuras configurables, **separadas** del OPEX; no se asume regulación estatal específica.
- Factores por estado/canal en seguros son variables, no reglas hardcodeadas.
- Precios de combustible, cloud y comisiones son proxies editables.
- Auth real y object storage se activan en Fase 3–4; Fase 2 usa seeds en memoria + schema Prisma listo.

## 3. Mapa de módulos / sitemap

```
/login
/dashboard                    (soporte, no núcleo)
/templates                    Biblioteca
/templates/[industry]         Editor de plantilla
/costing                      Workspace costing
/pricing                      Workspace pricing
/scenarios                    Escenarios + sensibilidad
/commercial-tables            Generador de tablas
/documents                    Repositorio documental
/approvals                    Excepciones y liberaciones
/admin                        Roles, taxonomías, gobernanza
```

Módulos de dominio: Plantillas · Costing Engine · Pricing Engine · Escenarios · Documentos · Tablas comerciales · Gobernanza/Auditoría · Admin.

## 4. Flujos principales

1. Crear o duplicar plantilla maestra
2. Configurar categorías, drivers, fórmulas y supuestos
3. Crear modelo de costing desde plantilla
4. Aplicar estrategia de pricing
5. Ajustar descuentos, paquetes y escenarios (deltas)
6. Adjuntar documentos de respaldo
7. Generar tabla comercial anclada a versión
8. Exportar / copiar a presentación

## 5. Reglas UX accionables

- Desktop-first; densidad alta en tablas, no en dashboards.
- Edición tabular: Tab/Enter, copy/paste TSV, freeze primera columna, header sticky.
- Panel lateral para detalle de línea (fuente, owner, notas, historial).
- Warnings de unidades/frecuencia inconsistentes antes de calcular.
- Toda tabla comercial muestra `versionRef` visible.
- Cards solo para agrupar trabajo; la interacción hero es la grilla.
- Atajos previstos: `N` nueva línea, `/` buscar, `C` copiar tabla, `S` guardar.

## 6. Sistema visual (tokens)

Ver `src/app/globals.css`. Resumen:

| Token | Valor |
|---|---|
| Tipografía | Poppins |
| Fondo | `#f3f2ef` + gradiente sutil |
| Ink | `#1a1c1e` |
| Acento | `#1f4b3f` (verde consultivo) |
| Sidebar | `#14181c` |
| Radius | 2–6px |
| Shadows | mínimas |
| Tablas | header `#eceae5`, hover `#f6f5f2` |

## 7. Arquitectura técnica

- **Presentación:** Next.js App Router + Tailwind + componentes Meridian
- **Aplicación:** resolvers de caso, futuras server actions / API routes
- **Dominio:** `src/domain/engines` (costing, pricing, scenarios, commercial tables) — puro, testeable
- **Infraestructura:** Prisma + PostgreSQL, object storage documental, audit log

Capas deliberadamente separadas para que el motor financiero no dependa de React ni de Prisma.

## 8. Modelo de datos

Entidades en `prisma/schema.prisma`. Versionado:

- `IndustryTemplate`: `(code, version)` único; `parentId` para linaje
- `ModelVersion`: snapshot JSON inmutable al aprobar (`lockedAt`)
- `Scenario`: solo `deltas` JSON sobre base
- `CommercialTable`: obliga `modelVersionId`
- `AuditLog`: before/after en excepciones y cambios materiales

## 9. Reglas de negocio y auditoría

1. Sin set de supuestos activo → no emitir cotización
2. Tabla comercial → versión específica obligatoria
3. Excepción de pricing → `ApprovalRequest` + `AuditLog`
4. Cambio de driver/costo/descuento → recálculo automático
5. Versión `approved`/`locked` → no edición directa (duplicar)
6. Escenario → deltas únicamente
7. Cada industria trae taxonomía + plantilla + KPIs default
8. Descuento que rompe piso de margen → aprobación

## 10. MVP priorizado

1. Biblioteca + editor de plantillas
2. Motor costing + pricing con KPIs
3. Escenarios (deltas) + sensibilidad uni
4. Tablas comerciales copiables
5. Seeds 3 industrias
6. Cola de aprobaciones (mínima)
7. Documentos (metadata; storage en Fase 4)

## 11. Plan por fases

| Fase | Entrega |
|---|---|
| 1 | PRD, IA, tokens, reglas, modelo conceptual |
| 2 | Scaffold Next.js, design system, páginas, Prisma, seeds |
| 3 | Persistencia, editor editable, auth RBAC, exports |
| 4 | Auditoría completa, performance, estados vacíos, PDF/XLSX |

## Plantillas maestras (estructuras)

1. Catálogo de costos
2. Drivers
3. Supuestos
4. Pricing rules
5. Unit economics
6. Escenarios
7. Gobernanza / aprobaciones
8. Tablas comerciales

Todas soportan versionado, duplicación, lock por aprobación, diff y trazabilidad.
