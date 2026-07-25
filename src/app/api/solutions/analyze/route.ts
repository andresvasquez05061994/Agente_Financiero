import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeWithAI, isAiConfigured } from "@/domain/solution-intake/ai";
import { fetchSolutionUrl } from "@/domain/solution-intake/fetch-url";

const BodySchema = z.object({
  mode: z.enum(["prompt", "url"]),
  prompt: z.string().optional(),
  url: z.string().optional(),
  industryHint: z
    .enum(["technology", "logistics", "auto_insurance_us", "auto"])
    .optional(),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);
    const warnings: string[] = [];

    let text = "";
    let url: string | undefined;

    if (body.mode === "prompt") {
      text = (body.prompt ?? "").trim();
      if (text.length < 20) {
        return NextResponse.json(
          { error: "El prompt debe tener al menos 20 caracteres." },
          { status: 400 },
        );
      }
    } else {
      url = (body.url ?? "").trim();
      if (!url) {
        return NextResponse.json(
          { error: "Debes indicar una URL." },
          { status: 400 },
        );
      }
      const fetched = await fetchSolutionUrl(url);
      text = fetched.text;
      warnings.push(...fetched.warnings);
      if (body.prompt?.trim()) {
        text = `${body.prompt.trim()}\n\n--- Contenido URL ---\n${text}`;
      }
    }

    const { blueprint, warnings: aiWarnings } = await analyzeWithAI({
      mode: body.mode,
      text,
      url,
      industryHint: body.industryHint,
    });

    return NextResponse.json({
      blueprint,
      warnings: [...warnings, ...aiWarnings],
      aiConfigured: isAiConfigured(),
      provider: process.env.MISTRAL_API_KEY
        ? "mistral"
        : process.env.OPENAI_API_KEY
          ? "openai"
          : "heuristic",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al analizar la solución.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
