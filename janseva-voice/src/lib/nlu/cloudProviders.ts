import { SERVICE_CATEGORIES } from "@/lib/catalog";
import {
  detectScriptLanguage,
  interpretWithOfflineEngine,
} from "@/lib/nlu/offlineHinglishEngine";
import type {
  ClientProviderConfig,
  GrievanceDraft,
  LanguageMode,
  ProviderName,
  SlotName,
  VoiceFlowStage,
  VoiceIntent,
  VoiceTurnResponse,
} from "@/types/grievance";

interface CloudInterpretArgs {
  transcript: string;
  audioBase64?: string;
  mimeType?: string;
  currentDraft: GrievanceDraft;
  stage: VoiceFlowStage;
  pendingSlot: SlotName | null;
  languageMode: LanguageMode;
  providerConfig?: ClientProviderConfig;
}

const SYSTEM_PROMPT = `You are JanSeva Voice ("Bolke Form Bharo"), a warm, accessible civic voice assistant for India.
Citizens speak in Hindi (Devanagari), Hinglish, or Indian English to report everyday civic problems (water, electricity, roads, sanitation, welfare/ration).
Extract structured fields from the user's latest turn and update currentDraft. Preserve existing fields unless the user explicitly corrects them.
Return STRICT JSON with this exact schema:
{
  "transcriptUsed": "string (clean transcript of what user said)",
  "intent": "report | slot_answer | correction | confirm_submit | cancel_edit | status_check | unclear",
  "category": "water | electricity | roads | sanitation | welfare | health | transport | education | safety | general | null",
  "summary": "string (concise issue description)",
  "location": "string (locality, ward, sector, landmark)",
  "duration": "string",
  "urgency": "normal | urgent | emergency",
  "citizenName": "string",
  "phone": "string (10 digits or 'Not shared' if skipped)",
  "pendingSlot": "category | summary | location | duration | citizenName | phone | null",
  "stage": "listen | clarify | confirm",
  "replyHi": "string (natural polite Hindi in Devanagari)",
  "replyHinglish": "string (warm Hinglish)",
  "replyEn": "string (simple Indian English)"
}
Rules:
1. Required slots before stage="confirm": category, summary, location, citizenName, phone (can be "Not shared" if user skips).
2. Ask at most ONE missing field per turn, politely.
3. When stage becomes "confirm", summarize the full application in replyHi/replyHinglish/replyEn and ask user to say "Haan bhej do" or "Confirm".
4. If stage was already "confirm" and user confirms ("haan", "bhej do", "yes", "confirm", "submit"), return intent="confirm_submit" and stage="confirm".`;

function pickActiveProvider(config?: ClientProviderConfig): {
  provider: ProviderName;
  apiKey: string | null;
} {
  const preferred = config?.preferredProvider;

  if (preferred === "gemini" || (!preferred && process.env.GEMINI_API_KEY)) {
    const key = config?.geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (key) return { provider: "gemini", apiKey: key };
  }
  if (preferred === "openai" || (!preferred && process.env.OPENAI_API_KEY)) {
    const key = config?.openaiApiKey?.trim() || process.env.OPENAI_API_KEY?.trim();
    if (key) return { provider: "openai", apiKey: key };
  }
  if (preferred === "sarvam" || (!preferred && process.env.SARVAM_API_KEY)) {
    const key = config?.sarvamApiKey?.trim() || process.env.SARVAM_API_KEY?.trim();
    if (key) return { provider: "sarvam", apiKey: key };
  }

  return { provider: "built-in", apiKey: null };
}

function normalizeCloudPayload(
  rawJson: Record<string, unknown>,
  args: CloudInterpretArgs,
  engineUsed: ProviderName
): VoiceTurnResponse {
  const transcriptUsed =
    typeof rawJson.transcriptUsed === "string" && rawJson.transcriptUsed.trim()
      ? rawJson.transcriptUsed.trim()
      : args.transcript;

  const validCategories = Object.keys(SERVICE_CATEGORIES);
  const nextCategory =
    typeof rawJson.category === "string" && validCategories.includes(rawJson.category)
      ? (rawJson.category as GrievanceDraft["category"])
      : args.currentDraft.category;

  const nextDraft: GrievanceDraft = {
    category: nextCategory,
    summary:
      typeof rawJson.summary === "string" && rawJson.summary.trim()
        ? rawJson.summary.trim()
        : args.currentDraft.summary,
    location:
      typeof rawJson.location === "string" && rawJson.location.trim()
        ? rawJson.location.trim()
        : args.currentDraft.location,
    duration:
      typeof rawJson.duration === "string" && rawJson.duration.trim()
        ? rawJson.duration.trim()
        : args.currentDraft.duration,
    urgency:
      rawJson.urgency === "urgent" || rawJson.urgency === "emergency"
        ? rawJson.urgency
        : args.currentDraft.urgency,
    citizenName:
      typeof rawJson.citizenName === "string" && rawJson.citizenName.trim()
        ? rawJson.citizenName.trim()
        : args.currentDraft.citizenName,
    phone:
      typeof rawJson.phone === "string" && rawJson.phone.trim()
        ? rawJson.phone.trim()
        : args.currentDraft.phone,
    rawTranscripts: transcriptUsed
      ? [...args.currentDraft.rawTranscripts, transcriptUsed]
      : [...args.currentDraft.rawTranscripts],
  };

  const updatedFields: SlotName[] = [];
  if (nextDraft.category !== args.currentDraft.category) updatedFields.push("category");
  if (nextDraft.summary !== args.currentDraft.summary) updatedFields.push("summary");
  if (nextDraft.location !== args.currentDraft.location) updatedFields.push("location");
  if (nextDraft.duration !== args.currentDraft.duration) updatedFields.push("duration");
  if (nextDraft.citizenName !== args.currentDraft.citizenName) updatedFields.push("citizenName");
  if (nextDraft.phone !== args.currentDraft.phone) updatedFields.push("phone");

  const detectedLanguage = detectScriptLanguage(
    transcriptUsed || args.transcript,
    args.languageMode,
    args.currentDraft.rawTranscripts
  );
  const speakLang: "hi-IN" | "en-IN" =
    args.languageMode === "en-IN"
      ? "en-IN"
      : args.languageMode === "hi-IN"
        ? "hi-IN"
        : detectedLanguage === "en"
          ? "en-IN"
          : "hi-IN";

  const hi = String(rawJson.replyHi || rawJson.replyHinglish || "कृपया विवरण बताएं।");
  const hinglish = String(rawJson.replyHinglish || rawJson.replyHi || "Kripya jaankari batayein.");
  const en = String(rawJson.replyEn || "Please share the remaining details.");
  const speakText = speakLang === "en-IN" ? en : detectedLanguage === "hi" ? hi : hinglish;

  const validStage: VoiceFlowStage =
    rawJson.stage === "confirm" || rawJson.stage === "clarify" || rawJson.stage === "listen"
      ? rawJson.stage
      : "clarify";

  const validIntent: VoiceIntent =
    rawJson.intent === "report" ||
    rawJson.intent === "slot_answer" ||
    rawJson.intent === "correction" ||
    rawJson.intent === "confirm_submit" ||
    rawJson.intent === "cancel_edit" ||
    rawJson.intent === "status_check"
      ? rawJson.intent
      : "report";

  const pendingSlot =
    rawJson.pendingSlot === "category" ||
    rawJson.pendingSlot === "summary" ||
    rawJson.pendingSlot === "location" ||
    rawJson.pendingSlot === "duration" ||
    rawJson.pendingSlot === "citizenName" ||
    rawJson.pendingSlot === "phone"
      ? rawJson.pendingSlot
      : null;

  return {
    draft: nextDraft,
    stage: validStage,
    intent: validIntent,
    pendingSlot,
    updatedFields,
    detectedLanguage,
    assistantMessage: { hi, hinglish, en, speakText, speakLang },
    engineUsed,
  };
}

async function callGemini(
  apiKey: string,
  args: CloudInterpretArgs
): Promise<VoiceTurnResponse | null> {
  const parts: Array<Record<string, unknown>> = [
    {
      text: `${SYSTEM_PROMPT}\n\nCurrent Stage: ${args.stage}\nPending Slot: ${args.pendingSlot}\nCurrent Draft: ${JSON.stringify(args.currentDraft)}\nCitizen Transcript: "${args.transcript}"`,
    },
  ];

  if (args.audioBase64 && args.mimeType) {
    parts.push({
      inlineData: {
        mimeType: args.mimeType,
        data: args.audioBase64,
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
      signal: AbortSignal.timeout(12000),
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text) as Record<string, unknown>;
  return normalizeCloudPayload(parsed, args, "gemini");
}

async function callOpenAI(
  apiKey: string,
  args: CloudInterpretArgs
): Promise<VoiceTurnResponse | null> {
  let effectiveTranscript = args.transcript;

  if (!effectiveTranscript && args.audioBase64 && args.mimeType) {
    const audioBuffer = Buffer.from(args.audioBase64, "base64");
    const form = new FormData();
    form.append(
      "file",
      new Blob([audioBuffer], { type: args.mimeType }),
      "voice.webm"
    );
    form.append("model", "whisper-1");
    const sttRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(12000),
    });
    if (sttRes.ok) {
      const sttData = (await sttRes.json()) as { text?: string };
      effectiveTranscript = sttData.text ?? "";
    }
  }

  if (!effectiveTranscript) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Current Stage: ${args.stage}\nPending Slot: ${args.pendingSlot}\nCurrent Draft: ${JSON.stringify(args.currentDraft)}\nCitizen Transcript: "${effectiveTranscript}"`,
        },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;
  const parsed = JSON.parse(content) as Record<string, unknown>;
  return normalizeCloudPayload(
    parsed,
    { ...args, transcript: effectiveTranscript },
    "openai"
  );
}

export async function tryCloudInterpretation(
  args: CloudInterpretArgs
): Promise<VoiceTurnResponse | null> {
  const { provider, apiKey } = pickActiveProvider(args.providerConfig);
  if (!apiKey || provider === "built-in") {
    return null;
  }

  try {
    if (provider === "gemini") {
      return await callGemini(apiKey, args);
    }
    if (provider === "openai") {
      return await callOpenAI(apiKey, args);
    }
    if (provider === "sarvam" && args.audioBase64 && args.mimeType) {
      const audioBuffer = Buffer.from(args.audioBase64, "base64");
      const form = new FormData();
      form.append(
        "file",
        new Blob([audioBuffer], { type: args.mimeType }),
        "voice.webm"
      );
      form.append("model", "saarika:v2.5");
      form.append("language_code", args.languageMode === "en-IN" ? "en-IN" : "hi-IN");
      const sttRes = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: { "api-subscription-key": apiKey },
        body: form,
        signal: AbortSignal.timeout(12000),
      });
      if (sttRes.ok) {
        const sttData = (await sttRes.json()) as { transcript?: string };
        const sttText = sttData.transcript?.trim();
        if (sttText) {
          const result = await interpretWithOfflineEngine({
            transcript: sttText,
            currentDraft: args.currentDraft,
            stage: args.stage,
            pendingSlot: args.pendingSlot,
            languageMode: args.languageMode,
          });
          return { ...result, engineUsed: "sarvam" };
        }
      }
      return null;
    }
    return null;
  } catch {
    // Graceful silent fallback to built-in zero-config engine
    return null;
  }
}
