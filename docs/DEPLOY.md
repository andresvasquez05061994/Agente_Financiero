# Despliegue Meridian → GitHub + Vercel

## Antes de subir

1. **Nunca subas** `.env` (ya está en `.gitignore`).
2. La API de Mistral se configura solo en Vercel → Environment Variables.
3. Los proyectos del usuario viven en `localStorage` del navegador (por dispositivo).

## 1) Inicializar Git y GitHub

En la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Initial commit: Meridian costing and pricing platform"
```

Autenticación GitHub CLI (una vez):

```bash
gh auth login
```

Crear repo y publicar:

```bash
gh repo create meridian-pricing --private --source=. --remote=origin --push
```

> Cambia el nombre (`meridian-pricing`) si prefieres otro. Usa `--public` si debe ser público.

## 2) Importar en Vercel

1. Entra a [https://vercel.com](https://vercel.com) → **Add New Project**
2. Importa el repositorio de GitHub
3. Framework: **Next.js** (autodetectado)
4. Build Command: `npm run build` (default)
5. Output: default de Next.js

## 3) Variables de entorno en Vercel

Project → Settings → Environment Variables:

| Name | Value | Environments |
|------|--------|--------------|
| `MISTRAL_API_KEY` | tu clave Mistral | Production, Preview, Development |
| `MISTRAL_MODEL` | `mistral-small-latest` | Production, Preview, Development |

Opcional (solo si usas Postgres más adelante):

| Name | Value |
|------|--------|
| `DATABASE_URL` | connection string PostgreSQL |

Redeploy después de guardar variables.

## 4) Verificar

1. Abre la URL `*.vercel.app`
2. Ve a **Nuevo proyecto** → Evalúa una solución
3. Confirma que `analysisMode` / cobertura arquitectónica responden (IA activa)

## Notas

- Sin `MISTRAL_API_KEY` en Vercel, el análisis cae a heurística + cobertura arquitectónica.
- Prisma se genera en `postinstall` / `build`; no requiere DB para el MVP actual.
- Si rotaste la API de Mistral tras compartirla en chat, usa la nueva en Vercel.
