/** Extrae texto usable de una URL pública para análisis técnico. */

export async function fetchSolutionUrl(url: string): Promise<{
  text: string;
  warnings: string[];
}> {
  const warnings: string[] = [];
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("URL inválida.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Solo se permiten URLs http/https.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "MeridianSolutionAnalyzer/0.1",
        Accept: "text/html,application/xhtml+xml,application/json,text/plain",
      },
      redirect: "follow",
    });

    if (!res.ok) {
      throw new Error(`No se pudo leer la URL (${res.status}).`);
    }

    const contentType = res.headers.get("content-type") ?? "";
    const raw = await res.text();

    if (contentType.includes("application/json")) {
      return { text: raw.slice(0, 20000), warnings };
    }

    const text = htmlToText(raw);
    if (text.length < 80) {
      warnings.push(
        "El contenido extraído es corto; el análisis puede ser incompleto.",
      );
    }
    return { text: text.slice(0, 20000), warnings };
  } finally {
    clearTimeout(timeout);
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/h[1-6]>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
