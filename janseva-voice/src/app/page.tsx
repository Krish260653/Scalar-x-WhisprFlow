"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AssistantPromptCard } from "@/components/AssistantPromptCard";
import { ConfirmReadbackBanner } from "@/components/ConfirmReadbackBanner";
import { EngineSettingsModal } from "@/components/EngineSettingsModal";
import { HeaderBar } from "@/components/HeaderBar";
import { LiveExtractedForm } from "@/components/LiveExtractedForm";
import { LiveVoiceOrb } from "@/components/LiveVoiceOrb";
import { ReceiptCard } from "@/components/ReceiptCard";
import { SubmissionsDrawer } from "@/components/SubmissionsDrawer";
import { VoiceProgressStepper } from "@/components/VoiceProgressStepper";
import {
  createEmptyDraft,
  INITIAL_VOICE_SAMPLES,
  SERVICE_CATEGORIES,
  SLOT_QUICK_SAMPLES,
  type VoiceSampleScenario,
} from "@/lib/catalog";
import {
  useVoiceController,
  type VoiceCaptureResult,
} from "@/lib/voice/useVoiceController";
import type {
  AssistantMessage,
  ClientProviderConfig,
  GrievanceDraft,
  LanguageMode,
  ProviderName,
  ScriptDisplay,
  ServiceCategory,
  SlotName,
  SubmittedGrievance,
  VoiceFlowStage,
  VoiceTurnResponse,
} from "@/types/grievance";

const INITIAL_PROMPT: AssistantMessage = {
  hi: "नमस्ते! नीचे बड़ा माइक दबाइए और अपनी समस्या बोलिए — जैसे पानी, बिजली, सड़क, सफाई या राशन की शिकायत।",
  hinglish:
    "Namaste! Neeche bada mic dabaiye aur apni samasya boliye — jaise paani, bijli, sadak, safai ya ration ki shikayat.",
  en: "Namaste! Tap the mic below and speak your civic issue — like water supply, streetlight, road pothole, garbage, or ration services.",
  speakText:
    "Namaste! Mic dabakar apni samasya boliye — jaise paani, bijli, sadak ya safai ki shikayat.",
  speakLang: "hi-IN",
};

const HELP_GUIDE_SPEECH: Record<LanguageMode, { text: string; lang: "hi-IN" | "en-IN" }> = {
  auto: {
    text: "Bas mic dabaiye aur aise boliye: Mere mohalle Shastri Nagar Ward 14 mein 3 din se paani nahi aa raha hai. Baaqi saare sawal main aapse bolkar pooch lunga.",
    lang: "hi-IN",
  },
  "hi-IN": {
    text: "बस माइक दबाइए और ऐसे बोलिए: मेरे मोहल्ले शास्त्री नगर वार्ड 14 में 3 दिन से पानी नहीं आ रहा है। बाकी जानकारी मैं आपसे बोलकर पूछ लूंगा।",
    lang: "hi-IN",
  },
  "en-IN": {
    text: "Just tap the mic and say: There is a broken streetlight near Sector 22 metro gate for 4 days. I will ask any missing details by voice.",
    lang: "en-IN",
  },
};

function formatDigitsSpoken(id: string): string {
  return id
    .split("")
    .map((ch) => (ch === "-" ? ", " : ch))
    .join(" ");
}

function resolveSpokenPrompt(
  message: AssistantMessage,
  languageMode: LanguageMode,
  captionScript: ScriptDisplay
): { text: string; lang: "hi-IN" | "en-IN" } {
  if (languageMode === "en-IN" || (languageMode === "auto" && captionScript === "en")) {
    return { text: message.en, lang: "en-IN" };
  }
  if (languageMode === "hi-IN" || (languageMode === "auto" && captionScript === "hi")) {
    return { text: message.hi, lang: "hi-IN" };
  }
  return {
    text: message.speakLang === "en-IN" ? message.en : message.hinglish,
    lang: message.speakLang,
  };
}

export default function HomePage() {
  const [languageMode, setLanguageMode] = useState<LanguageMode>("auto");
  const [captionScript, setCaptionScript] = useState<ScriptDisplay>("hinglish");
  const [stage, setStage] = useState<VoiceFlowStage>("listen");
  const [draft, setDraft] = useState<GrievanceDraft>(() => createEmptyDraft());
  const [pendingSlot, setPendingSlot] = useState<SlotName | null>(null);
  const [updatedFields, setUpdatedFields] = useState<SlotName[]>([]);
  const [assistantMessage, setAssistantMessage] =
    useState<AssistantMessage>(INITIAL_PROMPT);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<SubmittedGrievance | null>(null);
  const [submissions, setSubmissions] = useState<SubmittedGrievance[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeProvider, setActiveProvider] =
    useState<ProviderName>("built-in");
  const [providerConfig, setProviderConfig] = useState<ClientProviderConfig>({
    preferredProvider: "built-in",
  });
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    try {
      const res = await fetch("/api/submissions");
      if (res.ok) {
        const data = (await res.json()) as {
          submissions?: SubmittedGrievance[];
        };
        if (Array.isArray(data.submissions)) {
          setSubmissions(data.submissions);
        }
      }
    } catch {
      // Non-fatal on initial load
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  // Restore session-only provider config if present
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.sessionStorage.getItem("janseva_provider_config");
      if (saved) {
        setProviderConfig(JSON.parse(saved) as ClientProviderConfig);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleProviderConfigChange = (next: ClientProviderConfig) => {
    setProviderConfig(next);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          "janseva_provider_config",
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
    }
  };

  const handleLanguageModeChange = (mode: LanguageMode) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setLanguageMode(mode);
    const nextScript: ScriptDisplay =
      mode === "hi-IN" ? "hi" : mode === "en-IN" ? "en" : "hinglish";
    setCaptionScript(nextScript);
  };

  const submitGrievance = useCallback(
    async (
      finalDraft: GrievanceDraft,
      detectedLang: ScriptDisplay,
      speakFn: (text: string, lang: "hi-IN" | "en-IN") => void
    ) => {
      setIsSubmitting(true);
      setErrorBanner(null);
      try {
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draft: finalDraft,
            languageUsed: detectedLang,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || "Unable to submit request");
        }
        const data = (await res.json()) as { submission: SubmittedGrievance };
        const receipt = data.submission;
        setSubmittedReceipt(receipt);
        setStage("submitted");
        setPendingSlot(null);
        setSubmissions((prev) => [receipt, ...prev]);

        const spokenDigits = formatDigitsSpoken(receipt.id);
        const confirmationMsg: AssistantMessage = {
          hi: `बधाई हो! आपकी शिकायत दर्ज हो गई है। आपका रसीद नंबर ${receipt.id} है।`,
          hinglish: `Shukriya! Aapki shikayat darj ho gayi hai. Aapka tracking number hai ${receipt.id}.`,
          en: `Your request has been submitted! Your tracking number is ${receipt.id}.`,
          speakText:
            languageMode === "en-IN" || detectedLang === "en"
              ? `Your request is submitted. Your tracking number is ${spokenDigits}.`
              : `Badhai ho, aapki shikayat darj ho gayi hai. Aapka rasid number hai ${spokenDigits}.`,
          speakLang:
            languageMode === "en-IN" || detectedLang === "en"
              ? "en-IN"
              : "hi-IN",
        };
        setAssistantMessage(confirmationMsg);
        speakFn(confirmationMsg.speakText, confirmationMsg.speakLang);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Submission failed."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [languageMode]
  );

  // Ref holder to break circular dependency between capture callback & speak
  const processTurnRef = useCallback(
    async (
      capture: VoiceCaptureResult,
      speakFn: (text: string, lang: "hi-IN" | "en-IN") => void
    ) => {
      setIsProcessing(true);
      setErrorBanner(null);

      try {
        const res = await fetch("/api/voice/interpret", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: capture.transcript,
            audioBase64: capture.audioBase64,
            mimeType: capture.mimeType,
            currentDraft: draft,
            stage,
            pendingSlot,
            languageMode,
            providerConfig,
          }),
        });

        if (!res.ok) {
          throw new Error("Could not interpret voice request");
        }

        const result = (await res.json()) as VoiceTurnResponse;
        setActiveProvider(result.engineUsed);
        setDraft(result.draft);
        setUpdatedFields(result.updatedFields);
        setPendingSlot(result.pendingSlot);
        setAssistantMessage(result.assistantMessage);

        if (languageMode === "auto") {
          setCaptionScript(result.detectedLanguage);
        }

        if (result.intent === "status_check") {
          if (result.statusMatch) {
            setDrawerOpen(true);
          }
          speakFn(
            result.assistantMessage.speakText,
            result.assistantMessage.speakLang
          );
          return;
        }

        if (result.intent === "confirm_submit") {
          await submitGrievance(
            result.draft,
            result.detectedLanguage,
            speakFn
          );
          return;
        }

        setStage(result.stage);
        speakFn(
          result.assistantMessage.speakText,
          result.assistantMessage.speakLang
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Voice request failed"
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [draft, languageMode, pendingSlot, providerConfig, stage, submitGrievance]
  );

  const voice = useVoiceController({
    languageMode,
    providerConfig,
    onCaptureComplete: (result) => {
      void processTurnRef(result, voice.speak);
    },
  });

  const handleSelectSample = (sample: VoiceSampleScenario) => {
    voice.setMicError(null);
    void processTurnRef({ transcript: sample.transcript }, voice.speak);
  };

  const handleTextSubmit = (text: string) => {
    voice.setMicError(null);
    void processTurnRef({ transcript: text }, voice.speak);
  };

  const handleRespeakField = (slot: SlotName) => {
    setStage("clarify");
    setPendingSlot(slot);
    const prompts: Record<SlotName, AssistantMessage> = {
      category: INITIAL_PROMPT,
      summary: {
        hi: "कृपया अपनी समस्या दोबारा बोलिए।",
        hinglish: "Kripya apni samasya dobara boliye.",
        en: "Please speak your issue description again.",
        speakText: "Kripya apni samasya dobara boliye.",
        speakLang: "hi-IN",
      },
      location: {
        hi: "कृपया नया स्थान, वार्ड या मोहल्ला बोलिए।",
        hinglish: "Kripya sahi ward, mohalla ya landmark bol dijiye.",
        en: "Please speak the updated location or landmark.",
        speakText: "Kripya sahi jagah ya ward bol dijiye.",
        speakLang: "hi-IN",
      },
      duration: {
        hi: "यह समस्या कब से चल रही है?",
        hinglish: "Yeh samasya kab se chal rahi hai?",
        en: "Since when has this been happening?",
        speakText: "Yeh samasya kab se chal rahi hai?",
        speakLang: "hi-IN",
      },
      citizenName: {
        hi: "कृपया अपना सही नाम बोलिए।",
        hinglish: "Kripya apna sahi naam bol dijiye.",
        en: "Please speak your name.",
        speakText: "Kripya apna sahi naam bol dijiye.",
        speakLang: "hi-IN",
      },
      phone: {
        hi: "कृपया 10 अंकों का मोबाइल नंबर बोलिए।",
        hinglish: "Kripya 10 digit mobile number bol dijiye.",
        en: "Please speak your 10-digit mobile number.",
        speakText: "Kripya apna mobile number bol dijiye.",
        speakLang: "hi-IN",
      },
    };
    const msg = prompts[slot];
    setAssistantMessage(msg);
    const spoken = resolveSpokenPrompt(msg, languageMode, captionScript);
    void voice.speak(spoken.text, spoken.lang);
  };

  const handleManualUpdate = (slot: SlotName, value: string) => {
    const nextDraft = { ...draft, [slot]: value };
    setDraft(nextDraft);
    setUpdatedFields([slot]);

    const readyForConfirm =
      Boolean(nextDraft.category) &&
      Boolean(nextDraft.summary.trim()) &&
      Boolean(nextDraft.location.trim()) &&
      Boolean(nextDraft.citizenName.trim()) &&
      Boolean(nextDraft.phone.trim());

    if (readyForConfirm) {
      setStage("confirm");
      setPendingSlot(null);
    }
  };

  const handleStartNew = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setDraft(createEmptyDraft());
    setStage("listen");
    setPendingSlot(null);
    setUpdatedFields([]);
    setSubmittedReceipt(null);
    setErrorBanner(null);
    setAssistantMessage(INITIAL_PROMPT);
  };

  const handleSelectCategoryHint = (category: ServiceCategory) => {
    const meta = SERVICE_CATEGORIES[category];
    setDraft((prev) => ({ ...prev, category }));
    const topicMsg: AssistantMessage = {
      hi: `${meta.labelHi} चुना गया। अब माइक दबाकर अपनी समस्या और जगह बताइए।`,
      hinglish: `${meta.labelHinglish} chuna gaya. Ab mic dabakar apni samasya aur jagah bolein.`,
      en: `Selected ${meta.labelEn}. Tap the mic and describe your issue and location.`,
      speakText:
        languageMode === "en-IN" || captionScript === "en"
          ? `Selected ${meta.labelEn}. Tap the mic and describe your issue and location.`
          : `${meta.labelHinglish} chuna gaya. Ab mic dabakar apni samasya aur jagah bolein.`,
      speakLang:
        languageMode === "en-IN" || captionScript === "en"
          ? "en-IN"
          : "hi-IN",
    };
    setAssistantMessage(topicMsg);
    const spoken = resolveSpokenPrompt(topicMsg, languageMode, captionScript);
    void voice.speak(spoken.text, spoken.lang);
  };

  const contextualSamples = useMemo(() => {
    if (stage === "confirm") return SLOT_QUICK_SAMPLES.confirm;
    if (stage === "clarify" && pendingSlot) {
      return SLOT_QUICK_SAMPLES[pendingSlot] ?? INITIAL_VOICE_SAMPLES;
    }
    return INITIAL_VOICE_SAMPLES;
  }, [pendingSlot, stage]);

  const hasAnyDraftData =
    Boolean(draft.category) ||
    Boolean(draft.summary) ||
    Boolean(draft.location) ||
    Boolean(draft.citizenName) ||
    Boolean(draft.phone);

  return (
    <div className="min-h-screen bg-[#FBF9EE] pb-12">
      <HeaderBar
        languageMode={languageMode}
        onLanguageModeChange={handleLanguageModeChange}
        submissionCount={submissions.length}
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        activeProvider={activeProvider}
        onResetFlow={handleStartNew}
      />

      <main className="mx-auto flex max-w-[540px] flex-col gap-3.5 px-4 pt-4">
        {stage !== "submitted" && (
          <div className="no-print text-center">
            <h1 className="font-editorial-serif text-3xl leading-tight tracking-tight sm:text-4xl">
              <span className="text-[#A3A195]">Don’t type, </span>
              <span className="text-[#141414]">just speak</span>
            </h1>
            <p className="mt-1 text-xs font-medium text-[#6E6C64]">
              बोलके फॉर्म भरो • Speak any civic or everyday issue to file by
              voice
            </p>
          </div>
        )}

        <VoiceProgressStepper stage={stage} />

        <AssistantPromptCard
          message={assistantMessage}
          captionScript={captionScript}
          onCaptionScriptChange={setCaptionScript}
          isSpeaking={voice.isSpeaking}
          muted={voice.muted}
          onToggleMute={() => voice.setMuted(!voice.muted)}
          onReplay={() => {
            const spoken = resolveSpokenPrompt(
              assistantMessage,
              languageMode,
              captionScript
            );
            void voice.speak(spoken.text, spoken.lang);
          }}
          showHelpButton={stage === "listen"}
          onPlayHelpGuide={() => {
            const guide = HELP_GUIDE_SPEECH[languageMode];
            void voice.speak(guide.text, guide.lang);
          }}
        />

        {errorBanner && (
          <div
            role="alert"
            className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
          >
            {errorBanner}
          </div>
        )}

        {stage === "submitted" && submittedReceipt ? (
          <ReceiptCard
            submission={submittedReceipt}
            onListenReceipt={() => {
              const spoken = formatDigitsSpoken(submittedReceipt.id);
              const isEnglish =
                languageMode === "en-IN" || captionScript === "en";
              void voice.speak(
                isEnglish
                  ? `Your tracking ID is ${spoken}. Department: ${submittedReceipt.departmentEn}.`
                  : `Aapka rasid number hai ${spoken}. Vibhag: ${submittedReceipt.departmentEn}.`,
                isEnglish ? "en-IN" : "hi-IN"
              );
            }}
            onStartNew={handleStartNew}
          />
        ) : (
          <>
            {stage === "confirm" && (
              <ConfirmReadbackBanner
                isSubmitting={isSubmitting}
                onConfirmSubmit={() =>
                  void submitGrievance(draft, captionScript, voice.speak)
                }
                onEditByVoice={() => {
                  setStage("clarify");
                  const editMsg: AssistantMessage = {
                    hi: "क्या बदलना है — पता, नाम, मोबाइल नंबर या समस्या? सीधे बोलिए या नीचे कार्ड में माइक दबाइए।",
                    hinglish:
                      "Kya badalna hai — pata, naam, mobile number ya samasya? Seedhe boliye ya neeche card mein mic dabaiye.",
                    en: "What would you like to change — location, name, phone, or issue? Speak now or tap the mic next to any field.",
                    speakText:
                      "Kya badalna hai? Pata, naam ya number bolkar batayein.",
                    speakLang: "hi-IN",
                  };
                  setAssistantMessage(editMsg);
                  const spoken = resolveSpokenPrompt(
                    editMsg,
                    languageMode,
                    captionScript
                  );
                  void voice.speak(spoken.text, spoken.lang);
                }}
              />
            )}

            <LiveVoiceOrb
              stage={stage}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isProcessing={isProcessing}
              interimTranscript={voice.interimTranscript}
              micError={voice.micError}
              needsCloudKeyHint={voice.needsCloudKeyHint}
              speechSupported={voice.speechSupported}
              waveformBars={voice.waveformBars}
              samples={contextualSamples}
              selectedCategory={draft.category}
              onOrbTap={() => void voice.startListening()}
              onSelectCategoryHint={handleSelectCategoryHint}
              onSelectSample={handleSelectSample}
              onTextSubmit={handleTextSubmit}
              onOpenSettings={() => setSettingsOpen(true)}
            />

            {hasAnyDraftData && (
              <LiveExtractedForm
                draft={draft}
                pendingSlot={pendingSlot}
                updatedFields={updatedFields}
                onRespeakField={handleRespeakField}
                onManualUpdate={handleManualUpdate}
              />
            )}
          </>
        )}
      </main>

      <SubmissionsDrawer
        open={drawerOpen}
        submissions={submissions}
        onClose={() => setDrawerOpen(false)}
        onSpeakStatus={(item) => {
          const isEnglish = languageMode === "en-IN" || captionScript === "en";
          void voice.speak(
            isEnglish
              ? `Request ${formatDigitsSpoken(item.id)}, ${item.location}, is currently ${item.status}.`
              : `Shikayat ${formatDigitsSpoken(item.id)}, ${item.location}, abhi ${item.status} par hai.`,
            isEnglish ? "en-IN" : "hi-IN"
          );
        }}
      />

      <EngineSettingsModal
        open={settingsOpen}
        config={providerConfig}
        onChange={handleProviderConfigChange}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
