import { NextRequest, NextResponse } from "next/server";
import { createEmptyDraft } from "@/lib/catalog";
import { tryCloudInterpretation } from "@/lib/nlu/cloudProviders";
import { interpretWithOfflineEngine } from "@/lib/nlu/offlineHinglishEngine";
import {
  findSubmissionByQuery,
  listSubmissions,
} from "@/lib/store/submissionsStore";
import type { VoiceTurnRequest } from "@/types/grievance";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<VoiceTurnRequest>;

    const transcript = typeof body.transcript === "string" ? body.transcript : "";
    const currentDraft = body.currentDraft ?? createEmptyDraft();
    const stage = body.stage ?? "listen";
    const pendingSlot = body.pendingSlot ?? null;
    const languageMode = body.languageMode ?? "auto";

    if (!transcript.trim() && !body.audioBase64) {
      return NextResponse.json(
        { error: "Either transcript or audioBase64 is required" },
        { status: 400 }
      );
    }

    const cloudResult = await tryCloudInterpretation({
      transcript,
      audioBase64: body.audioBase64,
      mimeType: body.mimeType,
      currentDraft,
      stage,
      pendingSlot,
      languageMode,
      providerConfig: body.providerConfig,
    });

    if (cloudResult) {
      return NextResponse.json(cloudResult);
    }

    const allSubmissions = await listSubmissions();
    const latestSubmission = allSubmissions[0] ?? null;

    const offlineResult = await interpretWithOfflineEngine({
      transcript,
      currentDraft,
      stage,
      pendingSlot,
      languageMode,
      latestSubmission,
      lookupStatus: async (query) => {
        if (!query) return latestSubmission;
        return (await findSubmissionByQuery(query)) ?? latestSubmission;
      },
    });

    return NextResponse.json(offlineResult);
  } catch (error) {
    console.error("POST /api/voice/interpret failed:", error);
    return NextResponse.json(
      { error: "Failed to interpret voice input" },
      { status: 500 }
    );
  }
}
