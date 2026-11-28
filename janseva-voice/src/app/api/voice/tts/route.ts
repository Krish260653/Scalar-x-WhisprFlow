import { NextRequest, NextResponse } from "next/server";
import type { ClientProviderConfig } from "@/types/grievance";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      lang?: "hi-IN" | "en-IN";
      providerConfig?: ClientProviderConfig;
    };

    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const preferred = body.providerConfig?.preferredProvider;
    const sarvamKey =
      body.providerConfig?.sarvamApiKey?.trim() ||
      process.env.SARVAM_API_KEY?.trim();

    if (
      sarvamKey &&
      (preferred === "sarvam" || !preferred)
    ) {
      try {
        const res = await fetch("https://api.sarvam.ai/text-to-speech", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-subscription-key": sarvamKey,
          },
          body: JSON.stringify({
            inputs: [text.slice(0, 480)],
            target_language_code: body.lang === "en-IN" ? "en-IN" : "hi-IN",
            speaker: "meera",
            model: "bulbul:v2",
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (res.ok) {
          const data = (await res.json()) as { audios?: string[] };
          if (data.audios?.[0]) {
            return NextResponse.json({
              provider: "sarvam",
              audioBase64: data.audios[0],
              mimeType: "audio/wav",
            });
          }
        }
      } catch {
        // Fall through cleanly to browser speechSynthesis
      }
    }

    const openaiKey =
      body.providerConfig?.openaiApiKey?.trim() ||
      process.env.OPENAI_API_KEY?.trim();

    if (openaiKey && (preferred === "openai" || !preferred)) {
      try {
        const res = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini-tts",
            voice: "alloy",
            input: text.slice(0, 480),
            response_format: "mp3",
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (res.ok) {
          const arrayBuffer = await res.arrayBuffer();
          return NextResponse.json({
            provider: "openai",
            audioBase64: Buffer.from(arrayBuffer).toString("base64"),
            mimeType: "audio/mpeg",
          });
        }
      } catch {
        // Fall through cleanly to browser speechSynthesis
      }
    }

    return NextResponse.json({ provider: "browser", fallback: true });
  } catch (error) {
    console.error("POST /api/voice/tts failed:", error);
    return NextResponse.json({ provider: "browser", fallback: true });
  }
}
