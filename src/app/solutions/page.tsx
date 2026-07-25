"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Redirige al flujo de plantillas (fuente única de proyectos del usuario). */
export default function SolutionsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/solutions/new");
  }, [router]);
  return null;
}
