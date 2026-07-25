"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function LegacySolutionRedirect() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    router.replace(`/templates/${params.id}`);
  }, [params.id, router]);
  return null;
}
