# Meridian

Workspace de **costeo, pricing y tablas comerciales** para ingenieros financieros.

Stack: Next.js · TypeScript · Tailwind · dominio puro en `src/domain`. Persistencia v1: `localStorage`.

## Despliegue (GitHub + Vercel)

Guía: [`docs/DEPLOY.md`](docs/DEPLOY.md)

Variables en Vercel (opcional para IA): `MISTRAL_API_KEY`, `MISTRAL_MODEL=mistral-small-latest`.

## Inicio rápido

```bash
npm install
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

Probar motores:

```bash
npm run test:engine
```

## Núcleo v1

1. **Nuevo proyecto** — en blanco o estructura desde prompt/URL (sin montos)
2. **Completar proyecto** — cliente, conceptos, cantidades, costos, pricing
3. **Guardar** / Excel export-import
4. **Costeo → Pricing → Tablas**

Detalle de producto: [`docs/PRODUCT.md`](docs/PRODUCT.md).
