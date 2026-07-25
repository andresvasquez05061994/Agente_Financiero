import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(31,75,63,0.12),transparent_40%),linear-gradient(135deg,#14181c_0%,#1f2a26_45%,#2a3530_100%)]" />
      <div className="relative w-full max-w-md border border-white/10 bg-[rgba(20,24,28,0.72)] p-8 text-white shadow-[var(--shadow-md)] backdrop-blur-md">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/55">
          Meridian
        </div>
        <h1 className="mt-2 font-[family-name:var(--font-poppins)] text-2xl font-semibold tracking-[-0.02em]">
          Acceso al workspace
        </h1>
        <p className="mt-2 text-[13px] text-white/65">
          Herramienta de consultoría financiera. Sin datos precargados.
        </p>
        <form className="mt-6 space-y-3">
          <label className="block text-[12px] text-white/70">
            Correo corporativo
            <input
              className="mt-1 w-full rounded-[var(--radius-md)] border border-white/15 bg-white/5 px-3 py-2 text-[13px] outline-none focus:border-white/40"
              placeholder="tu@empresa.com"
              autoComplete="username"
            />
          </label>
          <label className="block text-[12px] text-white/70">
            Contraseña
            <input
              type="password"
              className="mt-1 w-full rounded-[var(--radius-md)] border border-white/15 bg-white/5 px-3 py-2 text-[13px] outline-none focus:border-white/40"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </label>
          <Link href="/dashboard" className="mt-2 block">
            <Button className="w-full">Entrar al workspace</Button>
          </Link>
        </form>
      </div>
    </div>
  );
}
