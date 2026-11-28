"use client";

import { HelpCircle, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { AssistantMessage, ScriptDisplay } from "@/types/grievance";

interface AssistantPromptCardProps {
  message: AssistantMessage;
  captionScript: ScriptDisplay;
  onCaptionScriptChange: (script: ScriptDisplay) => void;
  isSpeaking: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onReplay: () => void;
  onPlayHelpGuide?: () => void;
  showHelpButton?: boolean;
}

const SCRIPT_TABS: Array<{ id: ScriptDisplay; label: string }> = [
  { id: "hi", label: "हिन्दी" },
  { id: "hinglish", label: "Hinglish" },
  { id: "en", label: "English" },
];

export function AssistantPromptCard({
  message,
  captionScript,
  onCaptionScriptChange,
  isSpeaking,
  muted,
  onToggleMute,
  onReplay,
  onPlayHelpGuide,
  showHelpButton = false,
}: AssistantPromptCardProps) {
  const displayText =
    captionScript === "hi"
      ? message.hi
      : captionScript === "en"
        ? message.en
        : message.hinglish;

  return (
    <section
      aria-live="polite"
      className="no-print rounded-2xl border border-[#E5E0D0] bg-white p-4 shadow-sm"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-2.5 w-2.5 rounded-full ${
              isSpeaking ? "animate-pulse bg-[#E8C6FF] ring-2 ring-[#141414]" : "bg-[#0A3D2E]"
            }`}
          />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0A3D2E]">
            {isSpeaking ? "Speaking..." : "JanSeva Voice Assistant"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {SCRIPT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCaptionScriptChange(tab.id)}
              className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold transition ${
                captionScript === tab.id
                  ? "bg-[#141414] text-white"
                  : "bg-[#FBF9EE] text-[#6E6C64] hover:text-[#141414]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-base font-medium leading-relaxed text-[#141414]">
        {displayText}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE0] pt-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#E5E0D0] bg-[#FBF9EE] px-3 py-1 text-xs font-semibold text-[#141414] transition hover:bg-[#E8C6FF]/40"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0A3D2E]" aria-hidden="true" />
            Replay
          </button>

          {showHelpButton && onPlayHelpGuide && (
            <button
              type="button"
              onClick={onPlayHelpGuide}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#E5E0D0] bg-[#FBF9EE] px-3 py-1 text-xs font-semibold text-[#141414] transition hover:bg-[#E8C6FF]/40"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              How to speak?
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute voice output" : "Mute voice output"}
          className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
            muted
              ? "bg-rose-50 text-rose-800"
              : "bg-[#0A3D2E]/10 text-[#0A3D2E]"
          }`}
        >
          {muted ? (
            <>
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              Muted
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Audio On
            </>
          )}
        </button>
      </div>
    </section>
  );
}
