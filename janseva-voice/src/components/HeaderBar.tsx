"use client";

import { AudioLines, FileText, Settings } from "lucide-react";
import type { LanguageMode, ProviderName } from "@/types/grievance";

interface HeaderBarProps {
  languageMode: LanguageMode;
  onLanguageModeChange: (mode: LanguageMode) => void;
  submissionCount: number;
  onOpenDrawer: () => void;
  onOpenSettings: () => void;
  activeProvider: ProviderName;
  onResetFlow?: () => void;
}

const LANGUAGE_OPTIONS: Array<{ value: LanguageMode; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "hi-IN", label: "हिन्दी" },
  { value: "en-IN", label: "EN" },
];

export function HeaderBar({
  languageMode,
  onLanguageModeChange,
  submissionCount,
  onOpenDrawer,
  onOpenSettings,
  activeProvider,
  onResetFlow,
}: HeaderBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-[#FBF9EE]/90 backdrop-blur-md">
      {/* Top Forest Emerald Announcement Strip */}
      <div className="bg-[#0A3D2E] px-4 py-1.5 text-center text-[11px] font-medium text-white">
        <span>
          JanSeva Voice — Everyday civic access for all •{" "}
          <span className="font-semibold text-[#E8C6FF]">
            {activeProvider === "built-in"
              ? "Free & Offline-ready"
              : `${activeProvider} active`}
          </span>
        </span>
      </div>

      {/* Floating Pill Navbar */}
      <div className="mx-auto max-w-4xl px-3 pt-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E0D0] bg-white/95 px-3.5 py-2 shadow-xs">
          <button
            type="button"
            onClick={onResetFlow}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#141414] text-white">
              <AudioLines className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-[#141414]">
              JanSeva
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Voice language selection"
              className="flex rounded-xl border border-[#E5E0D0] bg-[#FBF9EE] p-0.5"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = languageMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onLanguageModeChange(opt.value)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#141414] text-white"
                        : "text-[#6E6C64] hover:text-[#141414]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open My Requests"
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#141414]/20 bg-[#E8C6FF] px-3 text-xs font-bold text-[#141414] transition hover:brightness-95"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Requests</span>
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#141414] px-1 text-[10px] font-bold text-white">
                {submissionCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Voice Engine Settings"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E0D0] bg-[#FBF9EE] text-[#6E6C64] transition hover:text-[#141414]"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
