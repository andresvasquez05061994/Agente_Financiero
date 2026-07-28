# Meridian — núcleo v1

## Visión

Workspace de **costeo, pricing y tablas comerciales** para ingenieros financieros. El núcleo es el modelo financiero del proyecto (cliente/oportunidad), no un CRM.

## Alcance v1 (activo)

```
/dashboard                 Lista de proyectos
/solutions/new             Alta (prompt, URL o en blanco)
/templates                 Proyectos (mismo dominio)
/templates/[id]            Editor del proyecto
/costing                   Costeo del proyecto activo
/pricing                   Pricing del proyecto activo
/commercial-tables         Tablas comerciales copiables
```

Fuera de alcance en v1 (rutas redirigen a dashboard): escenarios, documentos, aprobaciones, admin, auth real.

## Flujo

1. Crear proyecto (manual o estructura desde prompt/URL)
2. Completar cliente, industria, conceptos (con moneda por línea), drivers y pricing
3. Calcular costeo
4. Calcular pricing
5. Generar / copiar tablas comerciales

## Reglas de producto

- No inventar montos financieros: la IA solo propone estructura (cantidades y costos en 0).
- Persistencia v1: `localStorage` del navegador.
- Moneda por concepto: USD o COP (sin FX). Pricing consolidado exige una sola moneda en el proyecto.
- Métodos de pricing en UI: cost-plus, margen objetivo, híbrido fijo + variable.
- Prisma/schema existe como base futura; no alimenta la UI en v1.

## Stack

- Next.js App Router + TypeScript + Tailwind
- Dominio puro en `src/domain/engines` (costing, pricing, commercial tables)
- Tipografía: Poppins

## Arquitectura

Capas separadas: presentación React → dominio puro → (futuro) Prisma. El motor financiero no depende de React ni de Prisma.
