"use client";

import { Check } from "lucide-react";
import type { VoiceFlowStage } from "@/types/grievance";

interface VoiceProgressStepperProps {
  stage: VoiceFlowStage;
}

const STEPS: Array<{ id: VoiceFlowStage; hi: string; en: string }> = [
  { id: "listen", hi: "1. बोलिए", en: "Speak" },
  { id: "clarify", hi: "2. जाँच", en: "Details" },
  { id: "confirm", hi: "3. सुनिए", en: "Confirm" },
  { id: "submitted", hi: "4. रसीद", en: "Receipt" },
];

export function VoiceProgressStepper({ stage }: VoiceProgressStepperProps) {
  const activeIdx = STEPS.findIndex((s) => s.id === stage);

  return (
    <nav aria-label="Voice filing progress" className="no-print w-full">
      <ol className="grid grid-cols-4 gap-1.5">
        {STEPS.map((step, index) => {
          const isCompleted = index < activeIdx || stage === "submitted";
          const isCurrent = index === activeIdx && stage !== "submitted";

          return (
            <li
              key={step.id}
              className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all ${
                isCurrent
                  ? "border-[#141414] bg-[#E8C6FF] text-[#141414] shadow-xs"
                  : isCompleted
                    ? "border-[#0A3D2E] bg-[#0A3D2E] text-white"
                    : "border-[#E5E0D0] bg-white text-[#6E6C64]"
              }`}
            >
              <span className="flex items-center gap-1 text-xs font-bold leading-tight">
                {isCompleted && (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {step.hi}
              </span>
              <span className="mt-0.5 text-[10px] font-medium opacity-85">
                {step.en}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
