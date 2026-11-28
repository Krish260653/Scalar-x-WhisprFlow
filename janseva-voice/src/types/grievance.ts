export type LanguageMode = "auto" | "hi-IN" | "en-IN";

export type ScriptDisplay = "hi" | "hinglish" | "en";

export type ServiceCategory =
  | "water"
  | "electricity"
  | "roads"
  | "sanitation"
  | "welfare"
  | "health"
  | "transport"
  | "education"
  | "safety"
  | "general";

export type UrgencyLevel = "normal" | "urgent" | "emergency";

export type VoiceFlowStage = "listen" | "clarify" | "confirm" | "submitted";

export type SlotName =
  | "category"
  | "summary"
  | "location"
  | "duration"
  | "citizenName"
  | "phone";

export type VoiceIntent =
  | "report"
  | "slot_answer"
  | "correction"
  | "confirm_submit"
  | "cancel_edit"
  | "status_check"
  | "unclear";

export type ProviderName = "built-in" | "gemini" | "sarvam" | "openai";

export interface ClientProviderConfig {
  preferredProvider: ProviderName;
  geminiApiKey?: string;
  sarvamApiKey?: string;
  openaiApiKey?: string;
}

export interface GrievanceDraft {
  category: ServiceCategory | null;
  summary: string;
  location: string;
  duration: string;
  urgency: UrgencyLevel;
  citizenName: string;
  phone: string;
  rawTranscripts: string[];
}

export interface AssistantMessage {
  hi: string;
  hinglish: string;
  en: string;
  speakText: string;
  speakLang: "hi-IN" | "en-IN";
}

export interface SubmittedGrievance {
  id: string;
  category: ServiceCategory;
  summary: string;
  location: string;
  duration: string;
  urgency: UrgencyLevel;
  citizenName: string;
  phone: string;
  rawTranscripts: string[];
  departmentEn: string;
  departmentHi: string;
  slaHours: number;
  status: "Submitted" | "Assigned" | "In Progress";
  createdAt: string;
  languageUsed: ScriptDisplay;
}

export interface VoiceTurnRequest {
  transcript: string;
  audioBase64?: string;
  mimeType?: string;
  currentDraft: GrievanceDraft;
  stage: VoiceFlowStage;
  pendingSlot: SlotName | null;
  languageMode: LanguageMode;
  providerConfig?: ClientProviderConfig;
}

export interface VoiceTurnResponse {
  draft: GrievanceDraft;
  stage: VoiceFlowStage;
  intent: VoiceIntent;
  pendingSlot: SlotName | null;
  updatedFields: SlotName[];
  detectedLanguage: ScriptDisplay;
  assistantMessage: AssistantMessage;
  engineUsed: ProviderName;
  statusMatch?: SubmittedGrievance | null;
}
