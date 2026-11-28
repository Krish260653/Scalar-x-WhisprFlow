"use client";

import { useState } from "react";
import { Keyboard, Loader2, Mic, Send, Square } from "lucide-react";
import { SERVICE_CATEGORIES, type VoiceSampleScenario } from "@/lib/catalog";
import type { ServiceCategory, VoiceFlowStage } from "@/types/grievance";

interface LiveVoiceOrbProps {
  stage: VoiceFlowStage;
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  interimTranscript: string;
  micError: string | null;
  needsCloudKeyHint?: boolean;
  speechSupported: boolean;
  waveformBars: number[];
  samples: VoiceSampleScenario[];
  selectedCategory: ServiceCategory | null;
  onOrbTap: () => void;
  onSelectCategoryHint: (category: ServiceCategory) => void;
  onSelectSample: (sample: VoiceSampleScenario) => void;
  onTextSubmit: (text: string) => void;
  onOpenSettings?: () => void;
}

const TOPIC_PILLS: Array<{ id: ServiceCategory; shortLabel: string }> = [
  { id: "water", shortLabel: "💧 Water / पानी" },
  { id: "electricity", shortLabel: "💡 Electricity / बिजली" },
  { id: "roads", shortLabel: "🛣️ Roads / सड़क" },
  { id: "sanitation", shortLabel: "🧹 Cleaning / सफाई" },
  { id: "health", shortLabel: "🏥 Hospital / अस्पताल" },
  { id: "transport", shortLabel: "🚌 Bus & Traffic" },
  { id: "welfare", shortLabel: "🪪 Ration / Docs" },
  { id: "general", shortLabel: "📣 Anything Else" },
];

export function LiveVoiceOrb({
  stage,
  isListening,
  isSpeaking,
  isProcessing,
  interimTranscript,
  micError,
  needsCloudKeyHint = false,
  speechSupported,
  waveformBars,
  samples,
  selectedCategory,
  onOrbTap,
  onSelectCategoryHint,
  onSelectSample,
  onTextSubmit,
  onOpenSettings,
}: LiveVoiceOrbProps) {
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [manualText, setManualText] = useState("");

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim() || isProcessing) return;
    onTextSubmit(manualText.trim());
    setManualText("");
  };

  return (
    <section className="no-print flex flex-col items-center rounded-3xl border border-[#E5E0D0] bg-white px-4 py-5 shadow-xs">
      {/* Live interim speech ticker */}
      {interimTranscript && (
        <div className="mb-3 w-full rounded-2xl border border-[#0A3D2E]/30 bg-[#FBF9EE] px-3.5 py-2.5 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0A3D2E]">
            सुन रहे हैं • Listening live
          </p>
          <p className="mt-0.5 text-sm font-medium text-[#141414]">
            “{interimTranscript}”
          </p>
        </div>
      )}

      {/* Familiar, High-Contrast Tactile Microphone Orb */}
      <div className="relative flex items-center justify-center py-2">
        {isListening && (
          <>
            <span className="animate-orb-pulse absolute h-32 w-32 rounded-full bg-[#0A3D2E]/20" />
            <span className="animate-orb-pulse absolute h-38 w-38 rounded-full bg-[#E8C6FF]/45 [animation-delay:0.4s]" />
          </>
        )}

        <button
          type="button"
          onClick={onOrbTap}
          disabled={isProcessing}
          aria-label={
            isListening
              ? "Stop listening and submit speech"
              : "Tap to speak your request"
          }
          className={`relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#141414] shadow-[0_3px_0_#141414] transition-transform active:translate-y-0.5 active:scale-95 disabled:opacity-60 ${
            isListening
              ? "bg-[#0A3D2E] text-white"
              : isSpeaking
                ? "bg-[#141414] text-white"
                : "bg-[#E8C6FF] text-[#141414] hover:brightness-95"
          }`}
        >
          {isProcessing ? (
            <Loader2 className="h-9 w-9 animate-spin" aria-hidden="true" />
          ) : isListening ? (
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-6 items-end gap-1" aria-hidden="true">
                {waveformBars.map((level, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(22, Math.round(level * 100))}%` }}
                    className="w-1.5 rounded-full bg-[#E8C6FF] transition-all duration-100"
                  />
                ))}
              </div>
              <Square className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
            </div>
          ) : (
            <Mic className="h-9 w-9" aria-hidden="true" />
          )}
        </button>
      </div>

      <p className="mt-2.5 text-center text-sm font-bold text-[#141414]">
        {isProcessing
          ? "समझ रहे हैं... • Understanding your speech"
          : isListening
            ? "बोलिए... रुकने या पूरा होने पर टैप करें • Listening..."
            : isSpeaking
              ? "जवाब देने के लिए माइक दबाएं • Tap mic to reply"
              : "माइक दबाकर बोलें • Tap & Speak"}
      </p>

      {!speechSupported && !micError && (
        <p className="mt-1.5 text-center text-xs text-[#6E6C64]">
          Browser SpeechRecognition is unavailable here — tap a topic or Voice
          Sample below, or use Type instead.
        </p>
      )}

      {micError && (
        <div
          role="alert"
          className="mt-2.5 w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-center text-xs font-medium text-amber-950"
        >
          <p>{micError}</p>
          {needsCloudKeyHint && onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-2 inline-flex items-center rounded-full bg-[#141414] px-3 py-1 text-[11px] font-bold text-white"
            >
              Open Voice Settings (Add Gemini / Sarvam Key)
            </button>
          )}
        </div>
      )}

      {/* Clear Citizen Problem Options (visible at listen stage so users immediately see what they can report) */}
      {stage === "listen" && (
        <div className="mt-5 w-full border-t border-[#EFECE0] pt-4">
          <p className="mb-2 text-center text-xs font-bold text-[#141414]">
            किस समस्या के लिए बोलना है? • Choose a topic or speak anything
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {TOPIC_PILLS.map((topic) => {
              const isSelected = selectedCategory === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onSelectCategoryHint(topic.id)}
                  title={SERVICE_CATEGORIES[topic.id].labelEn}
                  className={`inline-flex min-h-[36px] items-center rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? "border-[#141414] bg-[#0A3D2E] text-white"
                      : "border-[#E5E0D0] bg-[#FBF9EE] text-[#141414] hover:border-[#141414] hover:bg-[#E8C6FF]/45"
                  }`}
                >
                  {topic.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Contextual Quick Voice Samples */}
      <div className="mt-4 w-full border-t border-[#EFECE0] pt-3.5">
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#6E6C64]">
          एक टैप में उदाहरण सुनें/चलाएं • Quick Voice Samples
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {samples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isProcessing}
              onClick={() => onSelectSample(sample)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E5E0D0] bg-white px-3 py-1 text-xs font-semibold text-[#141414] transition hover:border-[#141414] hover:bg-[#E8C6FF]/35 disabled:opacity-50"
            >
              <span>{sample.label}</span>
              <span className="rounded bg-[#FBF9EE] px-1.5 py-0.5 text-[10px] font-bold text-[#6E6C64]">
                {sample.tag}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Secondary Keyboard Fallback */}
      <div className="mt-3 w-full">
        {!showKeyboard ? (
          <button
            type="button"
            onClick={() => setShowKeyboard(true)}
            className="mx-auto flex items-center gap-1.5 py-1 text-xs font-medium text-[#6E6C64] underline-offset-2 hover:text-[#141414] hover:underline"
          >
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            बोल नहीं सकते? लिखकर बताएं • Type instead
          </button>
        ) : (
          <form onSubmit={handleManualSubmit} className="mt-2 flex gap-2">
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Hindi, Hinglish ya English mein likhein..."
              className="min-h-[42px] flex-1 rounded-xl border border-[#D8D2C2] bg-[#FBF9EE] px-3 text-sm text-[#141414] placeholder:text-[#94A3B8] focus:border-[#141414] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualText.trim() || isProcessing}
              aria-label="Send message"
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-[#0A3D2E] px-3.5 text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
