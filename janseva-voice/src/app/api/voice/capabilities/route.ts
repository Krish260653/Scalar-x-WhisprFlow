import { NextResponse } from "next/server";
import type { ProviderName } from "@/types/grievance";

export async function GET() {
  let serverProvider: ProviderName = "built-in";
  if (process.env.GEMINI_API_KEY?.trim()) {
    serverProvider = "gemini";
  } else if (process.env.OPENAI_API_KEY?.trim()) {
    serverProvider = "openai";
  } else if (process.env.SARVAM_API_KEY?.trim()) {
    serverProvider = "sarvam";
  }

  return NextResponse.json({
    serverProvider,
    hasServerAudioProvider: serverProvider !== "built-in",
  });
}
