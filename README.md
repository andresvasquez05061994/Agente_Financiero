# Meridian

Plataforma web de **costing, pricing, escenarios y tablas comerciales** para ingenieros financieros.

Stack: Next.js · TypeScript · Tailwind · Prisma · PostgreSQL · dominio puro en `src/domain`.

## Despliegue (GitHub + Vercel)

Guía paso a paso: [`docs/DEPLOY.md`](docs/DEPLOY.md)

Variables mínimas en Vercel: `MISTRAL_API_KEY`, `MISTRAL_MODEL=mistral-small-latest`.

## Inicio rápido (UI + motores, sin DB)

```bash
npm install
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

Probar motores:

```bash
npm run test:engine
```

## Base de datos (opcional en Fase 2)

1. Copiar `.env.example` → `.env` y configurar `DATABASE_URL`
2. `npm run db:generate`
3. `npm run db:push`
4. `npm run db:seed`

La UI actual ya funciona con seeds en `src/data/seeds/industries.ts` (Tech, Logística, Seguros US Auto).

## Estructura

```
src/
  app/                 # Pantallas
  components/          # Shell, UI, tablas comerciales
  data/seeds/          # Casos por industria
  domain/              # Tipos + motores (costing/pricing/scenarios/tables)
  lib/                 # utils
prisma/                # Schema + seed persistente
docs/PRODUCT.md        # PRD y arquitectura
```

## Roles

Admin · Financial Engineer · Sales/Commercial · Viewer/Executive

## Flujo profesional (sin datos inventados)

1. **Nuevo proyecto** — en blanco, o estructura desde prompt/URL (sin montos)
2. **Completar plantilla** — cliente, recursos, cantidades, costos, pricing
3. **Guardar** / **Excel** export-import
4. **Costing → Pricing → Tablas** solo si tus datos están completos

La IA (Mistral) solo propone estructura. Cantidades, costos y márgenes los capturas tú.

```bash
# .env
MISTRAL_API_KEY=...
MISTRAL_MODEL=mistral-small-latest
```
