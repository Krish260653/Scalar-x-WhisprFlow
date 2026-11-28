"use client";

import { useEffect } from "react";
import { Cpu, ShieldCheck, X } from "lucide-react";
import type { ClientProviderConfig, ProviderName } from "@/types/grievance";

interface EngineSettingsModalProps {
  open: boolean;
  config: ClientProviderConfig;
  onChange: (next: ClientProviderConfig) => void;
  onClose: () => void;
}

const PROVIDERS: Array<{ id: ProviderName; title: string; desc: string }> = [
  {
    id: "built-in",
    title: "Built-in Hinglish Engine (Default)",
    desc: "Zero-config browser mic + Hindi/Hinglish/English NLU + Indian TTS. Works offline/free.",
  },
  {
    id: "gemini",
    title: "Gemini Multimodal Audio (gemini-2.5-flash)",
    desc: "Optional direct audio understanding for regional accents. Falls back automatically to built-in.",
  },
  {
    id: "sarvam",
    title: "Sarvam AI (Saarika STT + Bulbul TTS)",
    desc: "Optional Indian-language speech recognition and neural voices.",
  },
  {
    id: "openai",
    title: "OpenAI (Whisper + GPT-4o-mini)",
    desc: "Optional Whisper transcription + structured extraction.",
  },
];

export function EngineSettingsModal({
  open,
  config,
  onChange,
  onClose,
}: EngineSettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice Engine Settings"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#1E3A5F]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#141B29]">
              Voice & AI Engine
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3EFE8] text-[#141B29]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {PROVIDERS.map((p) => {
            const active = config.preferredProvider === p.id;
            return (
              <label
                key={p.id}
                className={`block cursor-pointer rounded-xl border p-3 transition ${
                  active
                    ? "border-[#D95D24] bg-[#FFF8F5]"
                    : "border-[#E5E0D8] hover:border-[#CBD5E1]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="provider"
                    checked={active}
                    onChange={() =>
                      onChange({ ...config, preferredProvider: p.id })
                    }
                    className="accent-[#D95D24]"
                  />
                  <span className="text-sm font-bold text-[#141B29]">
                    {p.title}
                  </span>
                </div>
                <p className="mt-1 pl-6 text-xs text-[#4A5568]">{p.desc}</p>
              </label>
            );
          })}
        </div>

        {config.preferredProvider !== "built-in" && (
          <div className="mt-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-3">
            <label className="block text-xs font-bold text-[#141B29]">
              Optional {config.preferredProvider.toUpperCase()} API Key (session
              only)
              <input
                type="password"
                value={
                  config.preferredProvider === "gemini"
                    ? config.geminiApiKey ?? ""
                    : config.preferredProvider === "sarvam"
                      ? config.sarvamApiKey ?? ""
                      : config.openaiApiKey ?? ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (config.preferredProvider === "gemini") {
                    onChange({ ...config, geminiApiKey: val });
                  } else if (config.preferredProvider === "sarvam") {
                    onChange({ ...config, sarvamApiKey: val });
                  } else {
                    onChange({ ...config, openaiApiKey: val });
                  }
                }}
                placeholder="Leave blank to use .env.local or built-in fallback"
                className="mt-1.5 w-full rounded-lg border border-[#D8D0C4] bg-white px-3 py-2 text-xs focus:border-[#D95D24] focus:outline-none"
              />
            </label>
          </div>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-950">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#157A55]"
            aria-hidden="true"
          />
          <span>
            Session keys are kept in memory / sessionStorage only and never
            persisted to disk. You can also configure keys in{" "}
            <code>.env.local</code>.
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[44px] w-full rounded-xl bg-[#1E3A5F] text-sm font-bold text-white"
        >
          Done
        </button>
      </div>
    </div>
  );
}
