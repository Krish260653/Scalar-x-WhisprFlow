import { SERVICE_CATEGORIES } from "@/lib/catalog";
import type {
  AssistantMessage,
  GrievanceDraft,
  LanguageMode,
  ScriptDisplay,
  ServiceCategory,
  SlotName,
  SubmittedGrievance,
  UrgencyLevel,
  VoiceFlowStage,
  VoiceIntent,
  VoiceTurnResponse,
} from "@/types/grievance";

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const HINGLISH_MARKERS = new Set([
  "paani",
  "pani",
  "bijli",
  "bijlee",
  "sadak",
  "sarak",
  "gaddha",
  "gaddhe",
  "kachra",
  "kooda",
  "kuda",
  "naali",
  "nali",
  "nal",
  "ration",
  "rashan",
  "mera",
  "meri",
  "mere",
  "naam",
  "ward",
  "mohalla",
  "mohalle",
  "gali",
  "din",
  "hafte",
  "hafta",
  "subah",
  "raat",
  "mein",
  "me",
  "ko",
  "ka",
  "ki",
  "ke",
  "nahi",
  "nhi",
  "haan",
  "ha",
  "bhej",
  "bhejo",
  "jama",
  "karo",
  "kardo",
  "karein",
  "dijiye",
  "hai",
  "hain",
  "ho",
  "raha",
  "rahi",
  "band",
  "toot",
  "tooti",
  "jaam",
  "andhera",
  "badbu",
  "shikayat",
  "samasya",
  "madad",
  "pata",
  "nagar",
  "chowk",
  "paas",
  "batao",
  "tanki",
  "khamba",
  "galat",
  "badlo",
  "theek",
  "thik",
]);

const CATEGORY_KEYWORDS: Record<ServiceCategory, Array<[string, number]>> = {
  water: [
    ["पानी", 4],
    ["पाइपलाइन", 5],
    ["पाइप", 4],
    ["नल", 3],
    ["टंकी", 4],
    ["जल", 3],
    ["टैंकर", 4],
    ["paani", 4],
    ["pani", 4],
    ["water", 3],
    ["pipeline", 5],
    ["pipe", 3],
    ["tanker", 4],
    ["tanki", 4],
    ["tap", 2],
    ["nal", 3],
    ["jal", 3],
    ["borewell", 4],
    ["leak", 3],
    ["no water", 5],
  ],
  electricity: [
    ["बिजली", 5],
    ["स्ट्रीटलाइट", 5],
    ["लाइट", 3],
    ["खंभा", 4],
    ["ट्रांसफार्मर", 5],
    ["करंट", 4],
    ["तार", 3],
    ["अंधेरा", 3],
    ["bijli", 5],
    ["bijlee", 5],
    ["streetlight", 5],
    ["street light", 5],
    ["electricity", 5],
    ["power cut", 5],
    ["outage", 4],
    ["blackout", 4],
    ["light", 2],
    ["khamba", 4],
    ["pole", 3],
    ["transformer", 5],
    ["voltage", 4],
    ["spark", 4],
    ["andhera", 3],
    ["wire", 3],
  ],
  roads: [
    ["सड़क", 5],
    ["गड्ढा", 5],
    ["गड्ढे", 5],
    ["फुटपाथ", 4],
    ["रास्ता", 3],
    ["sadak", 5],
    ["sarak", 5],
    ["road", 4],
    ["pothole", 5],
    ["potholes", 5],
    ["gaddha", 5],
    ["gaddhe", 5],
    ["footpath", 4],
    ["pavement", 4],
    ["manhole", 4],
    ["speed breaker", 4],
    ["broken road", 5],
  ],
  sanitation: [
    ["कूड़ा", 5],
    ["कचरा", 5],
    ["सफाई", 4],
    ["नाली", 5],
    ["सीवर", 5],
    ["गंदगी", 4],
    ["बदबू", 4],
    ["मच्छर", 3],
    ["kachra", 5],
    ["kooda", 5],
    ["kuda", 5],
    ["garbage", 5],
    ["trash", 4],
    ["waste", 3],
    ["safai", 4],
    ["clean", 2],
    ["naali", 5],
    ["nali", 4],
    ["drain", 4],
    ["sewer", 5],
    ["gutter", 5],
    ["badbu", 4],
    ["smell", 3],
    ["jaam", 3],
    ["mosquito", 3],
    ["fogging", 4],
  ],
  welfare: [
    ["राशन", 5],
    ["पेंशन", 5],
    ["आयुष्मान", 5],
    ["प्रमाण", 4],
    ["आधार", 4],
    ["योजना", 4],
    ["कार्ड", 3],
    ["सिलेंडर", 5],
    ["गैस", 4],
    ["बैंक", 4],
    ["पासपोर्ट", 5],
    ["डाकघर", 4],
    ["ration", 5],
    ["rashan", 5],
    ["pension", 5],
    ["ayushman", 5],
    ["certificate", 4],
    ["aadhar", 4],
    ["aadhaar", 4],
    ["yojana", 4],
    ["scheme", 3],
    ["welfare", 4],
    ["card", 2],
    ["lpg", 5],
    ["cylinder", 5],
    ["gas", 4],
    ["bank", 4],
    ["atm", 4],
    ["passport", 5],
    ["license", 4],
    ["domicile", 5],
    ["caste", 4],
    ["birth", 3],
  ],
  health: [
    ["अस्पताल", 5],
    ["डॉक्टर", 5],
    ["दवाई", 5],
    ["दवा", 4],
    ["इलाज", 4],
    ["एम्बुलेंस", 5],
    ["बुखार", 3],
    ["बीमार", 3],
    ["स्वास्थ्य", 4],
    ["hospital", 5],
    ["doctor", 5],
    ["medicine", 5],
    ["dawai", 5],
    ["dawa", 4],
    ["clinic", 5],
    ["phc", 5],
    ["ambulance", 5],
    ["health", 4],
    ["opd", 5],
    ["patient", 4],
    ["ilaaj", 4],
  ],
  transport: [
    ["बस", 4],
    ["मेट्रो", 5],
    ["ट्रेन", 5],
    ["रेलवे", 5],
    ["ट्रैफिक", 5],
    ["जाम", 3],
    ["ऑटो", 4],
    ["टिकट", 4],
    ["bus", 4],
    ["metro", 4],
    ["train", 5],
    ["railway", 5],
    ["traffic", 5],
    ["auto", 3],
    ["rickshaw", 4],
    ["transport", 5],
    ["ticket", 4],
    ["parking", 4],
  ],
  education: [
    ["स्कूल", 5],
    ["कॉलेज", 5],
    ["टीचर", 5],
    ["शिक्षक", 5],
    ["छात्रवृत्ति", 5],
    ["पढ़ाई", 4],
    ["school", 5],
    ["college", 5],
    ["teacher", 5],
    ["scholarship", 5],
    ["exam", 4],
    ["admission", 4],
    ["education", 5],
    ["padhai", 4],
  ],
  safety: [
    ["कुत्ते", 5],
    ["बंदर", 5],
    ["पुलिस", 5],
    ["चोरी", 5],
    ["पार्क", 4],
    ["पेड़", 4],
    ["आग", 4],
    ["शोर", 4],
    ["अतिक्रमण", 5],
    ["stray", 5],
    ["dog", 5],
    ["dogs", 5],
    ["kutte", 5],
    ["monkey", 5],
    ["bandar", 5],
    ["police", 5],
    ["theft", 5],
    ["chori", 5],
    ["safety", 4],
    ["park", 4],
    ["tree", 4],
    ["ped", 4],
    ["noise", 4],
    ["encroachment", 5],
    ["kabza", 5],
  ],
  general: [],
};

const SPOKEN_DIGIT_MAP: Record<string, string> = {
  "0": "0",
  zero: "0",
  oh: "0",
  shunya: "0",
  sunya: "0",
  शून्य: "0",
  जीरो: "0",
  "1": "1",
  one: "1",
  ek: "1",
  एक: "1",
  "2": "2",
  two: "2",
  do: "2",
  दो: "2",
  "3": "3",
  three: "3",
  teen: "3",
  तीन: "3",
  "4": "4",
  four: "4",
  char: "4",
  chaar: "4",
  चार: "4",
  "5": "5",
  five: "5",
  paanch: "5",
  panch: "5",
  पांच: "5",
  पाँच: "5",
  "6": "6",
  six: "6",
  chhe: "6",
  che: "6",
  छह: "6",
  छे: "6",
  "7": "7",
  seven: "7",
  saat: "7",
  सात: "7",
  "8": "8",
  eight: "8",
  aath: "8",
  आठ: "8",
  "9": "9",
  nine: "9",
  nau: "9",
  नौ: "9",
};

const NAME_STOPWORDS = new Set([
  "paani",
  "pani",
  "bijli",
  "sadak",
  "kachra",
  "naali",
  "ward",
  "sector",
  "gali",
  "water",
  "light",
  "road",
  "pothole",
  "garbage",
  "complaint",
  "shikayat",
  "samasya",
  "skip",
  "haan",
  "yes",
  "no",
  "nahi",
  "mobile",
  "phone",
  "number",
  "पानी",
  "बिजली",
  "सड़क",
  "कचरा",
  "नाली",
  "शिकायत",
  "समस्या",
  "वार्ड",
  "सेक्टर",
]);

export function normalizeDevanagariDigits(input: string): string {
  return input.replace(/[०-९]/g, (ch) =>
    String("०१२३४५६७८९".indexOf(ch))
  );
}

export function detectScriptLanguage(
  text: string,
  languageMode: LanguageMode,
  priorTranscripts: string[] = []
): ScriptDisplay {
  if (languageMode === "hi-IN") {
    return DEVANAGARI_REGEX.test(text) ? "hi" : "hinglish";
  }
  if (languageMode === "en-IN") {
    return "en";
  }

  const detectRaw = (sample: string): ScriptDisplay | null => {
    if (DEVANAGARI_REGEX.test(sample)) return "hi";
    const tokens = sample
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter(Boolean);
    const hinglishHits = tokens.filter((token) =>
      HINGLISH_MARKERS.has(token)
    ).length;
    if (hinglishHits >= 1) return "hinglish";
    if (tokens.some((token) => /[a-z]/i.test(token))) return "en";
    return null;
  };

  const current = detectRaw(text);
  if (current === "hi" || current === "hinglish") return current;

  // If the current utterance is short/numeric (e.g. "9876543210" or "Sector 22"),
  // honor the citizen's prior Hindi/Hinglish context in auto mode.
  for (let i = priorTranscripts.length - 1; i >= 0; i--) {
    const prior = detectRaw(priorTranscripts[i]);
    if (prior) return prior;
  }
  return current ?? "hinglish";
}

function isPureGreetingOrFiller(text: string): boolean {
  const cleaned = text
    .trim()
    .toLowerCase()
    .replace(/[।.,!?]+$/g, "");
  return /^(?:hi|hello|hey|namaste|namaskar|ok|okay|haan|yes|no|nahi|thanks|thank you|dhanyawad|नमस्ते|नमस्कार|धन्यवाद|हाँ|ठीक है)$/i.test(
    cleaned
  );
}

export function inferCategoryAndUrgency(
  text: string,
  existingCategory: ServiceCategory | null,
  existingUrgency: UrgencyLevel
): { category: ServiceCategory | null; urgency: UrgencyLevel } {
  const lower = text.toLowerCase();
  let bestCategory: ServiceCategory | null = existingCategory;
  let bestScore = 0;

  (Object.keys(CATEGORY_KEYWORDS) as ServiceCategory[]).forEach((cat) => {
    let score = 0;
    for (const [keyword, weight] of CATEGORY_KEYWORDS[cat]) {
      if (lower.includes(keyword.toLowerCase())) {
        score += weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  });

  // Universal fallback: accept ANY substantive everyday citizen issue under "general"
  if (!bestCategory && !isPureGreetingOrFiller(text) && text.trim().length >= 8) {
    bestCategory = "general";
  }

  let urgency: UrgencyLevel = existingUrgency;
  if (
    /(spark|short circuit|live wire|electric shock|flood|open manhole|accident|चिंगारी|करंट|आग|खतरनाक)/i.test(
      lower
    )
  ) {
    urgency = "emergency";
  } else if (
    /(no water|nahi aa raha|नहीं आ रहा|paani nahi|पानी नहीं|dangerous|dark|andhera|अंधेरा|badbu|बदबू|3 din|4 din|5 din|3 दिन|4 दिन|week|हफ्ते|bahut)/i.test(
      lower
    )
  ) {
    urgency = urgency === "emergency" ? "emergency" : "urgent";
  }

  return { category: bestCategory, urgency };
}

export function extractIndianPhone(text: string): {
  phone: string | null;
  skipped: boolean;
} {
  const normalized = normalizeDevanagariDigits(text);
  if (
    /\b(skip|nahi dena|mat likho|anonymous|baad mein|no phone|don'?t want|chhodo)\b/i.test(
      normalized
    ) ||
    /(नहीं देना|छोड़ो|स्किप|बाद में|नंबर नहीं)/.test(normalized)
  ) {
    return { phone: null, skipped: true };
  }

  // Direct numeric pattern (allows spaces/hyphens inside the 10 digits)
  const stripped = normalized.replace(/(?:\+?91[\s-]*)?(\d[\d\s-]{8,13}\d)/g, "$1");
  const candidateMatches = stripped.match(/[6-9](?:[\s-]?\d){9}/g);
  if (candidateMatches) {
    for (const match of candidateMatches) {
      const digits = match.replace(/\D/g, "");
      if (/^[6-9]\d{9}$/.test(digits)) {
        return { phone: digits, skipped: false };
      }
    }
  }

  // Spoken digit words run (e.g. "nau aath saat...")
  const tokens = normalized
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  let digitRun = "";
  for (const token of tokens) {
    if (token in SPOKEN_DIGIT_MAP) {
      digitRun += SPOKEN_DIGIT_MAP[token];
      if (digitRun.length === 10 && /^[6-9]\d{9}$/.test(digitRun)) {
        return { phone: digitRun, skipped: false };
      }
      if (digitRun.length > 10) {
        digitRun = digitRun.slice(-10);
        if (/^[6-9]\d{9}$/.test(digitRun)) {
          return { phone: digitRun, skipped: false };
        }
      }
    } else if (digitRun.length < 10) {
      digitRun = "";
    }
  }

  return { phone: null, skipped: false };
}

export function extractDuration(text: string): string | null {
  const normalized = normalizeDevanagariDigits(text);
  const countMatch = normalized.match(
    /(\d+|ek|do|teen|char|chaar|paanch|chhe|saat|aath|nau|das|one|two|three|four|five|six|seven|eight|nine|ten|दो|तीन|चार|पाँच|पांच|एक|कई)\s*(din|दिन|hafte|हफ्ते|सप्ताह|mahine|महीने|ghante|घंटे|days?|weeks?|months?|hours?)(?:\s*(?:se|से|for|since))?/i
  );
  if (countMatch) {
    return countMatch[0].trim();
  }

  const relativeMatch = normalized.match(
    /(for\s+(?:the\s+)?(?:past|last)\s+\d+\s+(?:days?|weeks?|months?|hours?)|kal\s+se|parso\s+se|subah\s+se|aaj\s+subah|कल\s+से|सुबह\s+से|परसों\s+से|since\s+yesterday|since\s+morning)/i
  );
  if (relativeMatch) {
    return relativeMatch[0].trim();
  }

  return null;
}

function cleanExtractedPhrase(raw: string): string {
  return raw
    .replace(/[।.,!?]+$/g, "")
    .replace(/^\s*(?:at|in|near|mein|me|के पास|में|पर)\s+/i, "")
    .replace(
      /\s+(?:mein|में|me|par|पर|ke\s+paas|के\s+पास|se|से|hai|है|hain|हैं)$/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function extractCitizenName(
  text: string,
  pendingSlot: SlotName | null
): string | null {
  const normalized = normalizeDevanagariDigits(text).trim();

  const patterns: RegExp[] = [
    /(?:मेरा\s+नाम|नाम)\s+([^\d,।.!?\n]{2,35}?)(?=\s+(?:है|हैं|और|मोबाइल|फोन|नंबर|नम्बर)\b|[।.,!\n]|$)/i,
    /(?:mera\s+naam|naam|my\s+name\s+is|this\s+is|i\s+am|i'm)\s+([a-zA-Z\u0900-\u097F]+(?:\s+[a-zA-Z\u0900-\u097F]+){0,2}?)(?=\s+(?:hai|hoon|hu|bol|speaking|and|aur|mobile|phone|number)\b|[.,!\n]|$)/i,
    /(?:मैं|main)\s+([^\d,।.!?\n]{2,30}?)\s+(?:बोल\s+रहा|बोल\s+रही|bol\s+raha|bol\s+rahi)/i,
  ];

  for (const regex of patterns) {
    const match = normalized.match(regex);
    if (match?.[1]) {
      const candidate = cleanExtractedPhrase(match[1]);
      if (isValidNameCandidate(candidate)) {
        return candidate;
      }
    }
  }

  if (pendingSlot === "citizenName") {
    const stripped = cleanExtractedPhrase(
      normalized.replace(/\b(?:hai|hoon|hu|ji|जी|है)\b/gi, " ")
    );
    const words = stripped.split(/\s+/).filter(Boolean);
    if (
      words.length >= 1 &&
      words.length <= 3 &&
      !/\d/.test(stripped) &&
      isValidNameCandidate(stripped)
    ) {
      return stripped;
    }
  }

  return null;
}

function isValidNameCandidate(candidate: string): boolean {
  if (candidate.length < 2 || candidate.length > 40) return false;
  const words = candidate.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 4) return false;
  return !words.some((w) => NAME_STOPWORDS.has(w));
}

export function extractLocation(
  text: string,
  pendingSlot: SlotName | null
): string | null {
  const normalized = normalizeDevanagariDigits(text).trim();

  // Handle "nahi Ward 14 nahi Ward 18" style inline location replacement
  const correctionPair = normalized.match(
    /(?:ward|वार्ड|sector|सेक्टर|gali|गली)\s*\d+\s*(?:nahi|नहीं)\s*((?:ward|वार्ड|sector|सेक्टर|gali|गली)\s*\d+[^।.,!\n]*)/i
  );
  if (correctionPair?.[1]) {
    return cleanExtractedPhrase(correctionPair[1]);
  }

  // Structured Indian locality + landmark capture (ASCII + Devanagari boundary safe)
  const localityPattern =
    /((?:[A-Za-z\u0900-\u097F0-9-]+\s+){0,4}(?:ward|वार्ड|sector|सेक्टर|gali|गली|colony|कॉलोनी|nagar|नगर|vihar|विहार|chowk|चौक|bazaar|बाजार|bazar|market|road|रोड|marg|मार्ग|gate|गेट|metro|station|स्टेशन|bus\s*stop|bus\s*stand|stand|स्टैंड|tanki|टंकी|mohalla|मोहल्ला|मोहल्ले|enclave|block|phase|kendra|केंद्र|gaon|गाँव|गांव|village|gram|ग्राम|panchayat|पंचायत|tehsil|तहसील|zila|जिला|district|layout|extension|park|पार्क|mandi|मंडी|hospital|अस्पताल|school|स्कूल|mandir|मंदिर|masjid|मस्जिद|bridge|पुल|flyover|crossing|chauraha|चौराहा|tiraha|तिराहा|phatak|फाटक|ghar|घर)(?:\s+(?!(?:mein|में|me|par|पर|for|since|aur|और|hai|है|hain|हैं|se|से|ka|ke|ki|के\s+पास|के\s+बाहर|के\s+सामने|ke\s+paas|ke\s+bahar|ke\s+saamne|near|का|की|के|streetlight|paani|pani|bijli|sadak|kachra|naali|pothole|doctor|bus|atm|cylinder)(?=\s|$|[।.,!?]))(?:no\.?|number|नंबर)?\s*[A-Za-z0-9\u0900-\u097F-]+){0,4})/i;

  const localityMatch = normalized.match(localityPattern);
  if (localityMatch?.[1]) {
    let loc = localityMatch[1];
    // Trim leading boilerplate like "मेरे मोहल्ले" or "there is a pothole near"
    loc = loc
      .replace(
        /^(?:mere\s+mohalle|mere\s+gaon|मेरे\s+मोहल्ले|मेरे\s+गाँव|मेरे\s+गांव|there\s+is\s+.*?near|pothole\s+near|issue\s+(?:in|at|near)|problem\s+(?:in|at|near)|in|at|near)\s+/i,
        ""
      )
      .replace(/\s+(?:mein|में|me|for|since|ke\s+paas|के\s+पास|ke\s+bahar|के\s+बाहर|ke\s+saamne|के\s+सामने)(?=\s|$).*$/i, "");
    const cleaned = cleanExtractedPhrase(loc);
    if (cleaned.length >= 4) {
      return cleaned;
    }
  }

  // Postposition locality fallback: "<Place> mein / ke paas / ke bahar ..."
  const postPosMatch = normalized.match(
    /^([A-Za-z\u0900-\u097F0-9\s-]{3,45}?)\s+(?:mein|में|ke\s+paas|के\s+पास|ke\s+bahar|के\s+बाहर|ke\s+saamne|के\s+सामने)(?=\s|$|[।.,!?])/i
  );
  if (postPosMatch?.[1]) {
    const cleaned = cleanExtractedPhrase(
      postPosMatch[1].replace(/^(?:mere|hamare|my|the|mere\s+ghar|मेरे|हमारे)\s+/i, "")
    );
    if (cleaned.length >= 3 && !/^(ek|do|teen|\d+)\s*(din|दिन|days?)/i.test(cleaned)) {
      return cleaned;
    }
  }

  // Prepositional fallback ("near X", "X mein", "X ke paas")
  const prepMatch = normalized.match(
    /(?:near|at|in|के\s+पास|में)\s+([A-Za-z\u0900-\u097F0-9\s-]{4,55}?)(?=\s+(?:mein|में|for|since|\d+\s*(?:din|दिन|days?)|streetlight|pothole|paani|पानी|bijli|बिजली|kachra|कचरा|band|बंद)|[।.,!\n]|$)/i
  );
  if (prepMatch?.[1]) {
    const cleaned = cleanExtractedPhrase(prepMatch[1]);
    if (cleaned.length >= 4 && !/^(ek|do|teen|\d+)\s*(din|दिन|days?)/i.test(cleaned)) {
      return cleaned;
    }
  }

  if (pendingSlot === "location") {
    const direct = cleanExtractedPhrase(
      normalized.replace(
        /^(?:mera\s+pata|pata|location|address|पता)\s*(?:hai|:|is)?\s*/i,
        ""
      )
    );
    if (direct.length >= 3 && !/^(haan|yes|ok|skip)$/i.test(direct)) {
      return direct;
    }
  }

  return null;
}

function buildCleanSummary(text: string, existingSummary: string): string {
  // Strip trailing self-intro or phone clauses so summary stays crisp
  const stripped = normalizeDevanagariDigits(text)
    .replace(
      /[।.]?\s*(?:mera\s+naam|मेरा\s+नाम|my\s+name\s+is|mera\s+mobile|मेरा\s+मोबाइल|mobile\s+number|phone\s+number).*$/i,
      ""
    )
    .trim();

  if (!stripped || stripped.length < 6) {
    return existingSummary;
  }

  if (!existingSummary) {
    return stripped;
  }

  if (existingSummary.toLowerCase().includes(stripped.toLowerCase())) {
    return existingSummary;
  }
  return existingSummary;
}

function detectCorrectionTarget(text: string): {
  isCorrection: boolean;
  target: SlotName | "ask_which" | null;
} {
  const lower = text.toLowerCase();
  const hasCorrectionCue =
    /(nahi|galat|badlo|badal|change|edit|wrong|नहीं|गलत|बदलो|बदलना)/i.test(
      lower
    );
  if (!hasCorrectionCue) {
    return { isCorrection: false, target: null };
  }

  if (/(ward|वार्ड|sector|सेक्टर|gali|गली|pata|location|address|पता|जगह|nagar|colony)/i.test(lower)) {
    return { isCorrection: true, target: "location" };
  }
  if (/(naam|name|नाम)/i.test(lower)) {
    return { isCorrection: true, target: "citizenName" };
  }
  if (/(phone|mobile|number|नंबर|मोबाइल|फ़ोन)/i.test(lower)) {
    return { isCorrection: true, target: "phone" };
  }
  if (/(samasya|issue|problem|summary|समस्या|शिकायत|category|vibhag)/i.test(lower)) {
    return { isCorrection: true, target: "summary" };
  }

  return { isCorrection: true, target: "ask_which" };
}

function isConfirmationUtterance(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return /\b(haan|ha|han|yes|ok|okay|theek\s*hai|thik\s*hai|sahi\s*hai|bhej\s*do|bhejo|jama\s*karo|jama\s*karein|jama\s*kar\s*do|submit|confirm|proceed|kar\s*do|kar\s*dijiye)\b/i.test(
    normalized
  ) || /(हाँ|हां|ठीक है|सही है|भेज दो|जमा करो|जमा करें|कन्फर्म)/.test(text);
}

function isStatusQuery(text: string): { isStatus: boolean; query: string } {
  const idMatch = text.match(/JSV-\d{4}-\d{4}/i);
  if (idMatch) {
    return { isStatus: true, query: idMatch[0].toUpperCase() };
  }
  if (
    /(status|track|स्टेटस|स्थिति|ट्रैक|purani\s+shikayat|meri\s+shikayat|मेरी\s+शिकायत|check\s+complaint)/i.test(
      text
    )
  ) {
    const digits = normalizeDevanagariDigits(text).match(/\d{4,10}/)?.[0] ?? "";
    return { isStatus: true, query: digits };
  }
  return { isStatus: false, query: "" };
}

function pickNextMissingSlot(draft: GrievanceDraft): SlotName | null {
  if (!draft.category || !draft.summary.trim()) return "summary";
  if (!draft.location.trim()) return "location";
  if (!draft.citizenName.trim()) return "citizenName";
  if (!draft.phone.trim()) return "phone";
  return null;
}

function makeMessage(
  hi: string,
  hinglish: string,
  en: string,
  preferred: ScriptDisplay,
  languageMode: LanguageMode
): AssistantMessage {
  const speakLang: "hi-IN" | "en-IN" =
    languageMode === "en-IN"
      ? "en-IN"
      : languageMode === "hi-IN"
        ? "hi-IN"
        : preferred === "en"
          ? "en-IN"
          : "hi-IN";

  const speakText =
    speakLang === "en-IN" ? en : preferred === "hi" ? hi : hinglish;

  return { hi, hinglish, en, speakText, speakLang };
}

function buildSlotPrompt(
  slot: SlotName,
  draft: GrievanceDraft,
  preferred: ScriptDisplay,
  languageMode: LanguageMode
): AssistantMessage {
  const catMeta = draft.category ? SERVICE_CATEGORIES[draft.category] : null;
  switch (slot) {
    case "category":
    case "summary":
      return makeMessage(
        "कृपया अपनी समस्या विस्तार से बताइए — जैसे पानी, बिजली, सड़क, सफाई या राशन से जुड़ी परेशानी।",
        "Kripya apni samasya thoda aur saaf batayein — jaise paani, bijli, sadak, safai ya ration ki dikkat.",
        "Please describe the issue you want to report — such as water supply, electricity, road, sanitation, or ration services.",
        preferred,
        languageMode
      );
    case "location": {
      const prefixHi = catMeta ? `${catMeta.labelHi} की शिकायत नोट कर ली है। ` : "";
      const prefixHinglish = catMeta ? `${catMeta.labelHinglish} ki samasya samajh li. ` : "";
      const prefixEn = catMeta ? `Got it, ${catMeta.labelEn}. ` : "";
      return makeMessage(
        `${prefixHi}कृपया मोहल्ला, वार्ड, सेक्टर या पास की कोई पहचान बोल दीजिए?`,
        `${prefixHinglish}Yeh kis mohalle, ward, sector ya jagah ki baat hai? Bolkar batayein.`,
        `${prefixEn}Which locality, ward, sector, or nearby landmark is this at?`,
        preferred,
        languageMode
      );
    }
    case "citizenName":
      return makeMessage(
        `ठीक है, ${draft.location} नोट हो गया। अब कृपया अपना नाम बोल दीजिए?`,
        `Theek hai, ${draft.location} note ho gaya. Ab kripya apna naam bol dijiye?`,
        `Noted ${draft.location}. Could you please speak your name?`,
        preferred,
        languageMode
      );
    case "phone":
      return makeMessage(
        `धन्यवाद ${draft.citizenName} जी। अपडेट के लिए अपना 10 अंकों का मोबाइल नंबर बोलिए, या 'नंबर नहीं देना' बोलकर आगे बढ़ें।`,
        `Dhanyawad ${draft.citizenName} ji. SMS update ke liye 10 digit mobile number boliye, ya 'skip' bol dijiye.`,
        `Thank you ${draft.citizenName}. Please speak your 10-digit mobile number for updates, or say 'skip' to continue.`,
        preferred,
        languageMode
      );
    case "duration":
      return makeMessage(
        "यह समस्या कब से चल रही है?",
        "Yeh samasya kab se chal rahi hai?",
        "Since when has this issue been happening?",
        preferred,
        languageMode
      );
  }
}

function buildConfirmationPrompt(
  draft: GrievanceDraft,
  preferred: ScriptDisplay,
  languageMode: LanguageMode
): AssistantMessage {
  const cat = draft.category ? SERVICE_CATEGORIES[draft.category] : SERVICE_CATEGORIES.welfare;
  const phoneHi =
    draft.phone === "Not shared" ? "नंबर साझा नहीं" : `नंबर ${draft.phone}`;
  const phoneHinglish =
    draft.phone === "Not shared" ? "number skip" : `number ${draft.phone}`;
  const phoneEn =
    draft.phone === "Not shared" ? "phone skipped" : `mobile ${draft.phone}`;

  return makeMessage(
    `ध्यान से सुनिए: ${cat.departmentHi} में शिकायत — स्थान ${draft.location}, समस्या: ${draft.summary}। नाम ${draft.citizenName}, ${phoneHi}। क्या मैं यह शिकायत जमा कर दूँ? 'हाँ भेज दो' बोलिए या नीचे दबाइए।`,
    `Sun lijiye: ${cat.departmentEn} ko shikayat — jagah ${draft.location}, samasya: ${draft.summary}. Naam ${draft.citizenName}, ${phoneHinglish}. Kya main yeh jama kar doon? 'Haan bhej do' boliye ya neeche dabaiye.`,
    `Please confirm your details: ${cat.departmentEn} request at ${draft.location} for "${draft.summary}". Filed by ${draft.citizenName}, ${phoneEn}. Say 'Confirm' or 'Yes' to submit.`,
    preferred,
    languageMode
  );
}

export interface InterpretOfflineParams {
  transcript: string;
  currentDraft: GrievanceDraft;
  stage: VoiceFlowStage;
  pendingSlot: SlotName | null;
  languageMode: LanguageMode;
  lookupStatus?: (query: string) => Promise<SubmittedGrievance | null>;
  latestSubmission?: SubmittedGrievance | null;
}

export async function interpretWithOfflineEngine(
  params: InterpretOfflineParams
): Promise<VoiceTurnResponse> {
  const transcript = params.transcript.trim();
  const draft: GrievanceDraft = {
    ...params.currentDraft,
    rawTranscripts: transcript
      ? [...params.currentDraft.rawTranscripts, transcript]
      : [...params.currentDraft.rawTranscripts],
  };

  const detectedLanguage = detectScriptLanguage(
    transcript,
    params.languageMode,
    params.currentDraft.rawTranscripts
  );

  if (!transcript) {
    return {
      draft,
      stage: params.stage,
      intent: "unclear",
      pendingSlot: params.pendingSlot,
      updatedFields: [],
      detectedLanguage,
      assistantMessage: makeMessage(
        "आवाज़ साफ़ नहीं आई। कृपया माइक दबाकर फिर से बोलिए।",
        "Aawaz saaf nahi aayi. Kripya mic dabakar phir se boliye.",
        "I couldn't hear that clearly. Please tap the mic and speak again.",
        detectedLanguage,
        params.languageMode
      ),
      engineUsed: "built-in",
    };
  }

  // 1. Voice status check (available anytime before confirming submission)
  const statusCheck = isStatusQuery(transcript);
  if (statusCheck.isStatus && params.stage !== "confirm") {
    const match = params.lookupStatus
      ? await params.lookupStatus(statusCheck.query)
      : params.latestSubmission ?? null;
    if (match) {
      return {
        draft: params.currentDraft,
        stage: params.stage,
        intent: "status_check",
        pendingSlot: params.pendingSlot,
        updatedFields: [],
        detectedLanguage,
        statusMatch: match,
        assistantMessage: makeMessage(
          `आपकी शिकायत ${match.id} (${match.location}) का वर्तमान स्टेटस "${match.status}" है और यह ${match.departmentHi} को भेजी गई है।`,
          `Aapki shikayat ${match.id} (${match.location}) abhi "${match.status}" par hai aur ${match.departmentEn} ko bheji gayi hai.`,
          `Your request ${match.id} for ${match.location} is currently "${match.status}" with ${match.departmentEn}.`,
          detectedLanguage,
          params.languageMode
        ),
        engineUsed: "built-in",
      };
    }
    return {
      draft: params.currentDraft,
      stage: params.stage,
      intent: "status_check",
      pendingSlot: params.pendingSlot,
      updatedFields: [],
      detectedLanguage,
      statusMatch: null,
      assistantMessage: makeMessage(
        "कोई मिलती हुई रसीद नहीं मिली। कृपया 'Meri Shikayatein' में देखें या नई शिकायत बोलें।",
        "Koi milti hui rasid nahi mili. Kripya 'Meri Shikayatein' kholen ya nayi shikayat bolein.",
        "No matching receipt was found. You can open 'My Requests' or speak a new complaint.",
        detectedLanguage,
        params.languageMode
      ),
      engineUsed: "built-in",
    };
  }

  // 2. Check confirmation in confirm stage
  if (params.stage === "confirm" && isConfirmationUtterance(transcript)) {
    return {
      draft,
      stage: "confirm",
      intent: "confirm_submit",
      pendingSlot: null,
      updatedFields: [],
      detectedLanguage,
      assistantMessage: makeMessage(
        "ठीक है, आपकी शिकायत जमा की जा रही है...",
        "Theek hai, aapki shikayat jama ki ja rahi hai...",
        "Confirmed. Submitting your request now...",
        detectedLanguage,
        params.languageMode
      ),
      engineUsed: "built-in",
    };
  }

  // 3. Detect explicit corrections (works in clarify or confirm stage)
  const correction = detectCorrectionTarget(transcript);
  const updatedFields: SlotName[] = [];

  if (correction.isCorrection && correction.target === "ask_which" && !extractLocation(transcript, null) && !extractCitizenName(transcript, null) && !extractIndianPhone(transcript).phone) {
    return {
      draft,
      stage: "clarify",
      intent: "cancel_edit",
      pendingSlot: null,
      updatedFields: [],
      detectedLanguage,
      assistantMessage: makeMessage(
        "कोई बात नहीं। क्या बदलना है — पता, नाम, मोबाइल नंबर या समस्या? सीधे बोल दीजिए।",
        "Koi baat nahi. Kya badalna hai — pata, naam, mobile number ya samasya? Seedhe bol dijiye.",
        "No problem. Tell me what you'd like to change — location, name, phone number, or issue.",
        detectedLanguage,
        params.languageMode
      ),
      engineUsed: "built-in",
    };
  }

  // 4. Extract slots cleanly
  const isSlotAnswer =
    params.stage === "clarify" && params.pendingSlot !== null;

  const { category, urgency } = inferCategoryAndUrgency(
    transcript,
    draft.category,
    draft.urgency
  );
  if (category && category !== draft.category) {
    draft.category = category;
    updatedFields.push("category");
  }
  draft.urgency = urgency;

  // Location extraction (also overwrites if correction targets location)
  const effectiveLocationSlot =
    correction.target === "location" ? "location" : params.pendingSlot;
  const extractedLoc = extractLocation(transcript, effectiveLocationSlot);
  if (extractedLoc && (correction.target === "location" || !draft.location || extractedLoc !== draft.location)) {
    // Allow overwriting if explicit correction OR if pendingSlot was location
    if (
      !draft.location ||
      correction.target === "location" ||
      params.pendingSlot === "location"
    ) {
      draft.location = extractedLoc;
      updatedFields.push("location");
    }
  }

  // Duration extraction
  const extractedDur = extractDuration(transcript);
  if (extractedDur && (!draft.duration || correction.target === "summary")) {
    draft.duration = extractedDur;
    updatedFields.push("duration");
  }

  // Citizen name extraction
  const effectiveNameSlot =
    correction.target === "citizenName" ? "citizenName" : params.pendingSlot;
  const extractedName = extractCitizenName(transcript, effectiveNameSlot);
  if (
    extractedName &&
    (!draft.citizenName ||
      correction.target === "citizenName" ||
      params.pendingSlot === "citizenName")
  ) {
    draft.citizenName = extractedName;
    updatedFields.push("citizenName");
  }

  // Phone extraction
  const phoneResult = extractIndianPhone(transcript);
  if (phoneResult.phone) {
    draft.phone = phoneResult.phone;
    updatedFields.push("phone");
  } else if (phoneResult.skipped && (params.pendingSlot === "phone" || correction.target === "phone")) {
    draft.phone = "Not shared";
    updatedFields.push("phone");
  }

  // Summary extraction: populate on initial report, unclear summary, or summary edit
  if (
    !draft.summary ||
    params.pendingSlot === "summary" ||
    correction.target === "summary" ||
    (!isSlotAnswer && category && updatedFields.includes("category"))
  ) {
    const nextSummary = buildCleanSummary(
      transcript,
      correction.target === "summary" ? "" : draft.summary
    );
    if (nextSummary && nextSummary !== draft.summary) {
      draft.summary = nextSummary;
      if (!updatedFields.includes("summary")) {
        updatedFields.push("summary");
      }
    }
  }

  // 5. Determine next stage & prompt
  const nextMissing = pickNextMissingSlot(draft);
  const intent: VoiceIntent = correction.isCorrection
    ? "correction"
    : isSlotAnswer
      ? "slot_answer"
      : updatedFields.length > 0
        ? "report"
        : "unclear";

  if (nextMissing === null) {
    return {
      draft,
      stage: "confirm",
      intent,
      pendingSlot: null,
      updatedFields,
      detectedLanguage,
      assistantMessage: buildConfirmationPrompt(
        draft,
        detectedLanguage,
        params.languageMode
      ),
      engineUsed: "built-in",
    };
  }

  return {
    draft,
    stage: "clarify",
    intent,
    pendingSlot: nextMissing,
    updatedFields,
    detectedLanguage,
    assistantMessage: buildSlotPrompt(
      nextMissing,
      draft,
      detectedLanguage,
      params.languageMode
    ),
    engineUsed: "built-in",
  };
}
