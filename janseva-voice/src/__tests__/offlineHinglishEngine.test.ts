import { describe, expect, it } from "vitest";
import { createEmptyDraft } from "@/lib/catalog";
import {
  extractIndianPhone,
  interpretWithOfflineEngine,
} from "@/lib/nlu/offlineHinglishEngine";
import type { SubmittedGrievance } from "@/types/grievance";

const SAMPLE_STATUS_RECORD: SubmittedGrievance = {
  id: "JSV-2026-1042",
  category: "water",
  summary: "Main supply pipeline leaking near community water tank",
  location: "Indiranagar Ward 7",
  duration: "2 days",
  urgency: "urgent",
  citizenName: "Meena Sharma",
  phone: "9811223344",
  rawTranscripts: [],
  departmentEn: "Municipal Jal Board",
  departmentHi: "नगर जल बोर्ड",
  slaHours: 24,
  status: "In Progress",
  createdAt: "2026-11-27T08:15:00.000Z",
  languageUsed: "hinglish",
};

describe("offlineHinglishEngine", () => {
  it("extracts Hindi Devanagari water complaint slots accurately", async () => {
    const res = await interpretWithOfflineEngine({
      transcript:
        "मेरे मोहल्ले शास्त्री नगर वार्ड 14 में 3 दिन से पानी नहीं आ रहा है, पाइपलाइन टूट गई है। मेरा नाम रमेश कुमार है।",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });

    expect(res.draft.category).toBe("water");
    expect(res.draft.urgency).toBe("urgent");
    expect(res.draft.location).toContain("शास्त्री नगर वार्ड 14");
    expect(res.draft.duration).toContain("3 दिन");
    expect(res.draft.citizenName).toBe("रमेश कुमार");
    expect(res.stage).toBe("clarify");
    expect(res.pendingSlot).toBe("phone");
    expect(res.detectedLanguage).toBe("hi");
    expect(res.assistantMessage.speakLang).toBe("hi-IN");
  });

  it("supports a full Hinglish multi-turn conversation with voice correction and confirmation", async () => {
    const turn1 = await interpretWithOfflineEngine({
      transcript:
        "Sector 22 Noida metro gate ke paas streetlight 4 din se band hai, raat ko bahut andhera rehta hai",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });

    expect(turn1.draft.category).toBe("electricity");
    expect(turn1.draft.location).toBe("Sector 22 Noida metro gate");
    expect(turn1.draft.duration).toContain("4 din");
    expect(turn1.pendingSlot).toBe("citizenName");

    const turn2 = await interpretWithOfflineEngine({
      transcript: "Mera naam Arjun Verma hai",
      currentDraft: turn1.draft,
      stage: turn1.stage,
      pendingSlot: turn1.pendingSlot,
      languageMode: "auto",
    });

    expect(turn2.draft.citizenName).toBe("Arjun Verma");
    expect(turn2.pendingSlot).toBe("phone");

    const turn3 = await interpretWithOfflineEngine({
      transcript: "9876543210",
      currentDraft: turn2.draft,
      stage: turn2.stage,
      pendingSlot: turn2.pendingSlot,
      languageMode: "auto",
    });

    expect(turn3.draft.phone).toBe("9876543210");
    expect(turn3.stage).toBe("confirm");
    expect(turn3.pendingSlot).toBeNull();

    const turn4Correction = await interpretWithOfflineEngine({
      transcript: "Nahi Sector 22 nahi Sector 18 metro gate hai",
      currentDraft: turn3.draft,
      stage: turn3.stage,
      pendingSlot: turn3.pendingSlot,
      languageMode: "auto",
    });

    expect(turn4Correction.intent).toBe("correction");
    expect(turn4Correction.draft.location.toLowerCase()).toContain("sector 18");
    expect(turn4Correction.draft.citizenName).toBe("Arjun Verma");
    expect(turn4Correction.draft.phone).toBe("9876543210");
    expect(turn4Correction.stage).toBe("confirm");

    const turn5Confirm = await interpretWithOfflineEngine({
      transcript: "Haan bhej do",
      currentDraft: turn4Correction.draft,
      stage: turn4Correction.stage,
      pendingSlot: turn4Correction.pendingSlot,
      languageMode: "auto",
    });

    expect(turn5Confirm.intent).toBe("confirm_submit");
  });

  it("handles Indian English complaints and phone skipping", async () => {
    const turn1 = await interpretWithOfflineEngine({
      transcript:
        "There is a deep dangerous pothole near Indiranagar 100 Feet Road bus stop for one week",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });

    expect(turn1.draft.category).toBe("roads");
    expect(turn1.draft.location).toContain("Indiranagar 100 Feet Road");
    expect(turn1.detectedLanguage).toBe("en");
    expect(turn1.assistantMessage.speakLang).toBe("en-IN");
    expect(turn1.pendingSlot).toBe("citizenName");

    const turn2 = await interpretWithOfflineEngine({
      transcript: "Ananya Rao",
      currentDraft: turn1.draft,
      stage: turn1.stage,
      pendingSlot: turn1.pendingSlot,
      languageMode: "auto",
    });

    expect(turn2.draft.citizenName).toBe("Ananya Rao");
    expect(turn2.pendingSlot).toBe("phone");

    const turn3 = await interpretWithOfflineEngine({
      transcript: "skip",
      currentDraft: turn2.draft,
      stage: turn2.stage,
      pendingSlot: turn2.pendingSlot,
      languageMode: "auto",
    });

    expect(turn3.draft.phone).toBe("Not shared");
    expect(turn3.stage).toBe("confirm");
  });

  it("extracts spoken Hindi and Devanagari mobile numbers", () => {
    expect(extractIndianPhone("९८७६५४३२१०").phone).toBe("9876543210");
    expect(
      extractIndianPhone(
        "मेरा नंबर नौ आठ सात छह पांच चार तीन दो एक शून्य है"
      ).phone
    ).toBe("9876543210");
  });

  it("answers voice status check queries", async () => {
    const res = await interpretWithOfflineEngine({
      transcript: "Meri shikayat JSV-2026-1042 ka status batao",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
      lookupStatus: async (q) =>
        q === "JSV-2026-1042" ? SAMPLE_STATUS_RECORD : null,
    });

    expect(res.intent).toBe("status_check");
    expect(res.statusMatch?.id).toBe("JSV-2026-1042");
    expect(res.assistantMessage.hinglish).toContain("In Progress");
  });

  it("accepts any real-world Indian issue including health, safety, and unlisted general requests", async () => {
    const healthRes = await interpretWithOfflineEngine({
      transcript:
        "मेरे गाँव रामपुर में सरकारी अस्पताल में 5 दिन से डॉक्टर नहीं आ रहे हैं, मेरा नाम मोहन लाल है",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });
    expect(healthRes.draft.category).toBe("health");
    expect(healthRes.draft.location).toContain("रामपुर");
    expect(healthRes.draft.citizenName).toBe("मोहन लाल");
    expect(healthRes.pendingSlot).toBe("phone");

    const safetyRes = await interpretWithOfflineEngine({
      transcript: "Connaught Place mein stray dogs bahut pareshan kar rahe hain",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });
    expect(safetyRes.draft.category).toBe("safety");
    expect(safetyRes.draft.location).toBe("Connaught Place");
    expect(safetyRes.pendingSlot).toBe("citizenName");

    const unlistedRes = await interpretWithOfflineEngine({
      transcript: "Post office mein mera speed post packet 6 din se atka hai",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "auto",
    });
    expect(unlistedRes.draft.category).toBe("general");
    expect(unlistedRes.draft.summary).toContain("speed post packet");
    expect(unlistedRes.draft.location).toBe("Post office");
    expect(unlistedRes.stage).toBe("clarify");
    expect(unlistedRes.pendingSlot).toBe("citizenName");
  });

  it("strictly respects explicit en-IN languageMode for spoken output", async () => {
    const res = await interpretWithOfflineEngine({
      transcript: "Shastri Nagar mein paani nahi aa raha hai",
      currentDraft: createEmptyDraft(),
      stage: "listen",
      pendingSlot: null,
      languageMode: "en-IN",
    });

    expect(res.assistantMessage.speakLang).toBe("en-IN");
    expect(res.assistantMessage.speakText).toBe(res.assistantMessage.en);
  });
});
