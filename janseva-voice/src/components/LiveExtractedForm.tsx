"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Edit3,
  MapPin,
  Mic,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/catalog";
import type { GrievanceDraft, SlotName } from "@/types/grievance";

interface LiveExtractedFormProps {
  draft: GrievanceDraft;
  pendingSlot: SlotName | null;
  updatedFields: SlotName[];
  onRespeakField: (slot: SlotName) => void;
  onManualUpdate: (slot: SlotName, value: string) => void;
}

type TextSlotName = Exclude<SlotName, "category">;

interface FieldConfig {
  slot: TextSlotName;
  labelHi: string;
  labelEn: string;
  placeholder: string;
  icon: typeof MapPin;
  optional?: boolean;
}

const FIELD_CONFIGS: FieldConfig[] = [
  {
    slot: "summary",
    labelHi: "समस्या",
    labelEn: "Issue Summary",
    placeholder: "Waiting for issue details...",
    icon: Sparkles,
  },
  {
    slot: "location",
    labelHi: "पता / वार्ड",
    labelEn: "Location & Landmark",
    placeholder: "Waiting for ward, colony, or landmark...",
    icon: MapPin,
  },
  {
    slot: "duration",
    labelHi: "कब से",
    labelEn: "Duration",
    placeholder: "Not specified (optional)",
    icon: Clock,
    optional: true,
  },
  {
    slot: "citizenName",
    labelHi: "नागरिक का नाम",
    labelEn: "Citizen Name",
    placeholder: "Waiting for your name...",
    icon: User,
  },
  {
    slot: "phone",
    labelHi: "मोबाइल नंबर",
    labelEn: "Mobile Number",
    placeholder: "Waiting for 10-digit mobile or skip...",
    icon: Phone,
  },
];

export function LiveExtractedForm({
  draft,
  pendingSlot,
  updatedFields,
  onRespeakField,
  onManualUpdate,
}: LiveExtractedFormProps) {
  const [editingSlot, setEditingSlot] = useState<TextSlotName | null>(null);
  const [editValue, setEditValue] = useState("");

  const categoryMeta = draft.category
    ? SERVICE_CATEGORIES[draft.category]
    : null;

  const startManualEdit = (slot: TextSlotName, currentValue: string) => {
    setEditingSlot(slot);
    setEditValue(currentValue);
  };

  const commitManualEdit = (slot: TextSlotName) => {
    onManualUpdate(slot, editValue.trim());
    setEditingSlot(null);
  };

  return (
    <section className="no-print rounded-2xl border border-[#DFD8CE] bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#141B29]">
            लाइव फॉर्म • Voice-Filled Application
          </h2>
          <p className="text-xs text-[#64748B]">
            Automatically structured from your speech
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categoryMeta && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${categoryMeta.badgeClass}`}
            >
              <span>{categoryMeta.emoji}</span>
              <span>{categoryMeta.departmentEn}</span>
            </span>
          )}

          {draft.urgency !== "normal" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {draft.urgency === "emergency" ? "Emergency" : "Urgent"}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {FIELD_CONFIGS.map((field) => {
          const Icon = field.icon;
          const value = draft[field.slot];
          const isFilled = Boolean(value && value.trim());
          const isAsking = pendingSlot === field.slot;
          const wasUpdated = updatedFields.includes(field.slot);
          const isEditing = editingSlot === field.slot;

          return (
            <div
              key={field.slot}
              className={`rounded-xl border p-3 transition-all ${
                wasUpdated ? "animate-field-flash" : ""
              } ${
                isAsking
                  ? "border-[#D95D24] bg-[#FFF8F5]"
                  : isFilled
                    ? "border-[#E5E0D8] bg-white"
                    : "border-dashed border-[#DFD8CE] bg-[#FAF8F4]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      isFilled
                        ? "bg-[#157A55]/12 text-[#157A55]"
                        : isAsking
                          ? "bg-[#D95D24]/15 text-[#D95D24]"
                          : "bg-[#EAE5DC] text-[#64748B]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#4A5568]">
                        {field.labelHi} • {field.labelEn}
                      </span>
                      {isFilled && (
                        <Check
                          className="h-3.5 w-3.5 text-[#157A55]"
                          aria-label="Filled"
                        />
                      )}
                      {isAsking && !isFilled && (
                        <span className="rounded bg-[#D95D24]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#B84312]">
                          Listening next
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-1.5 flex gap-1.5">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitManualEdit(field.slot);
                            }
                          }}
                          autoFocus
                          className="min-h-[36px] flex-1 rounded-lg border border-[#1E3A5F]/40 bg-white px-2.5 text-sm text-[#141B29] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitManualEdit(field.slot)}
                          className="rounded-lg bg-[#157A55] px-3 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p
                        className={`mt-0.5 break-words text-sm ${
                          isFilled
                            ? "font-semibold text-[#141B29]"
                            : "italic text-[#94A3B8]"
                        }`}
                      >
                        {isFilled ? value : field.placeholder}
                      </p>
                    )}
                  </div>
                </div>

                {!isEditing && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRespeakField(field.slot)}
                      title={`Speak to update ${field.labelEn}`}
                      aria-label={`Speak to update ${field.labelEn}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] text-[#D95D24] transition hover:border-[#D95D24]"
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startManualEdit(field.slot, value)}
                      title={`Edit ${field.labelEn}`}
                      aria-label={`Edit ${field.labelEn}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] text-[#64748B] transition hover:text-[#141B29]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {draft.rawTranscripts.length > 0 && (
        <details className="mt-3 rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs text-[#4A5568]">
          <summary className="cursor-pointer font-semibold text-[#1E3A5F]">
            बोली गई बातचीत • Spoken Transcript ({draft.rawTranscripts.length})
          </summary>
          <ul className="mt-1.5 space-y-1 border-t border-[#E6E0D6] pt-1.5">
            {draft.rawTranscripts.map((line, i) => (
              <li key={i} className="leading-relaxed">
                {i + 1}. “{line}”
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
