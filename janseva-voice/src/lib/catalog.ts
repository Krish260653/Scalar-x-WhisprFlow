import type {
  GrievanceDraft,
  ServiceCategory,
  SlotName,
} from "@/types/grievance";

export interface ServiceCategoryMeta {
  id: ServiceCategory;
  labelEn: string;
  labelHi: string;
  labelHinglish: string;
  departmentEn: string;
  departmentHi: string;
  slaHours: number;
  slaLabelEn: string;
  slaLabelHi: string;
  emoji: string;
  badgeClass: string;
}

export const SERVICE_CATEGORIES: Record<ServiceCategory, ServiceCategoryMeta> = {
  water: {
    id: "water",
    labelEn: "Water Supply & Pipeline",
    labelHi: "जल आपूर्ति और पाइपलाइन",
    labelHinglish: "Paani aur Pipeline",
    departmentEn: "Municipal Jal Board",
    departmentHi: "नगर जल बोर्ड",
    slaHours: 24,
    slaLabelEn: "Within 24 hours",
    slaLabelHi: "24 घंटे के भीतर",
    emoji: "💧",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
  },
  electricity: {
    id: "electricity",
    labelEn: "Electricity & Streetlights",
    labelHi: "बिजली और स्ट्रीटलाइट",
    labelHinglish: "Bijli aur Streetlight",
    departmentEn: "State Power Discom",
    departmentHi: "विद्युत वितरण विभाग",
    slaHours: 12,
    slaLabelEn: "Within 12 hours",
    slaLabelHi: "12 घंटे के भीतर",
    emoji: "💡",
    badgeClass: "bg-amber-100 text-amber-950 border-amber-200",
  },
  roads: {
    id: "roads",
    labelEn: "Roads & Potholes",
    labelHi: "सड़क और गड्ढे",
    labelHinglish: "Sadak aur Gaddhe",
    departmentEn: "Public Works & Roads Dept",
    departmentHi: "लोक निर्माण एवं सड़क विभाग",
    slaHours: 72,
    slaLabelEn: "Within 3 days",
    slaLabelHi: "3 दिनों के भीतर",
    emoji: "🛣️",
    badgeClass: "bg-stone-200 text-stone-900 border-stone-300",
  },
  sanitation: {
    id: "sanitation",
    labelEn: "Sanitation & Drains",
    labelHi: "सफाई, कूड़ा और नाली",
    labelHinglish: "Safai, Kachra aur Naali",
    departmentEn: "Swachhata & Health Cell",
    departmentHi: "स्वच्छता एवं स्वास्थ्य प्रकोष्ठ",
    slaHours: 24,
    slaLabelEn: "Within 24 hours",
    slaLabelHi: "24 घंटे के भीतर",
    emoji: "🧹",
    badgeClass: "bg-emerald-100 text-emerald-950 border-emerald-200",
  },
  welfare: {
    id: "welfare",
    labelEn: "Ration, Banking & Documents",
    labelHi: "राशन, बैंक और प्रमाण पत्र",
    labelHinglish: "Ration, Bank aur Sarkari Kaam",
    departmentEn: "Jan Seva & Civil Supplies",
    departmentHi: "जन सेवा एवं नागरिक आपूर्ति",
    slaHours: 120,
    slaLabelEn: "Within 5 working days",
    slaLabelHi: "5 कार्यदिवस के भीतर",
    emoji: "🪪",
    badgeClass: "bg-orange-100 text-orange-950 border-orange-200",
  },
  health: {
    id: "health",
    labelEn: "Healthcare & Govt Hospital",
    labelHi: "स्वास्थ्य, डॉक्टर और अस्पताल",
    labelHinglish: "Hospital, Doctor aur Dawai",
    departmentEn: "District Health & Medical Cell",
    departmentHi: "जिला स्वास्थ्य एवं चिकित्सा प्रकोष्ठ",
    slaHours: 24,
    slaLabelEn: "Within 24 hours",
    slaLabelHi: "24 घंटे के भीतर",
    emoji: "🏥",
    badgeClass: "bg-rose-100 text-rose-950 border-rose-200",
  },
  transport: {
    id: "transport",
    labelEn: "Public Transport & Traffic",
    labelHi: "बस, मेट्रो और यातायात",
    labelHinglish: "Bus, Auto aur Traffic",
    departmentEn: "State Transport & Traffic Cell",
    departmentHi: "राज्य परिवहन एवं यातायात प्रकोष्ठ",
    slaHours: 48,
    slaLabelEn: "Within 48 hours",
    slaLabelHi: "48 घंटे के भीतर",
    emoji: "🚌",
    badgeClass: "bg-indigo-100 text-indigo-950 border-indigo-200",
  },
  education: {
    id: "education",
    labelEn: "Schools & Scholarships",
    labelHi: "स्कूल, कॉलेज और छात्रवृत्ति",
    labelHinglish: "School aur Shiksha",
    departmentEn: "District Education Office",
    departmentHi: "जिला शिक्षा अधिकारी कार्यालय",
    slaHours: 72,
    slaLabelEn: "Within 3 working days",
    slaLabelHi: "3 कार्यदिवस के भीतर",
    emoji: "🏫",
    badgeClass: "bg-violet-100 text-violet-950 border-violet-200",
  },
  safety: {
    id: "safety",
    labelEn: "Civic Safety, Parks & Nuisance",
    labelHi: "नागरिक सुरक्षा, पार्क एवं अन्य",
    labelHinglish: "Suraksha, Park aur Civic Samasya",
    departmentEn: "Municipal Enforcement & Safety",
    departmentHi: "नगर प्रवर्तन एवं नागरिक सुरक्षा",
    slaHours: 24,
    slaLabelEn: "Within 24 hours",
    slaLabelHi: "24 घंटे के भीतर",
    emoji: "🛡️",
    badgeClass: "bg-teal-100 text-teal-950 border-teal-200",
  },
  general: {
    id: "general",
    labelEn: "General Citizen Request",
    labelHi: "जन सुनवाई एवं सामान्य शिकायत",
    labelHinglish: "Jan Sunwai • Samanya Shikayat",
    departmentEn: "Jan Sunwai Citizen Helpdesk",
    departmentHi: "जन सुनवाई नागरिक सहायता केंद्र",
    slaHours: 48,
    slaLabelEn: "Within 48 hours",
    slaLabelHi: "48 घंटे के भीतर",
    emoji: "📣",
    badgeClass: "bg-slate-100 text-slate-900 border-slate-300",
  },
};

export function createEmptyDraft(): GrievanceDraft {
  return {
    category: null,
    summary: "",
    location: "",
    duration: "",
    urgency: "normal",
    citizenName: "",
    phone: "",
    rawTranscripts: [],
  };
}

export interface VoiceSampleScenario {
  id: string;
  tag: string;
  label: string;
  transcript: string;
  lang: "hi-IN" | "en-IN";
}

export const INITIAL_VOICE_SAMPLES: VoiceSampleScenario[] = [
  {
    id: "water-hi",
    tag: "हिन्दी",
    label: "💧 पानी की पाइपलाइन",
    transcript:
      "मेरे मोहल्ले शास्त्री नगर वार्ड 14 में 3 दिन से पानी नहीं आ रहा है, पाइपलाइन टूट गई है। मेरा नाम रमेश कुमार है।",
    lang: "hi-IN",
  },
  {
    id: "light-hinglish",
    tag: "Hinglish",
    label: "💡 Streetlight band hai",
    transcript:
      "Sector 22 Noida metro gate ke paas streetlight 4 din se band hai, raat ko bahut andhera rehta hai",
    lang: "en-IN",
  },
  {
    id: "road-en",
    tag: "English",
    label: "🛣️ Road pothole",
    transcript:
      "There is a deep dangerous pothole near Indiranagar 100 Feet Road bus stop for one week",
    lang: "en-IN",
  },
  {
    id: "clean-hinglish",
    tag: "Hinglish",
    label: "🧹 Kachra aur naali",
    transcript:
      "Gandhi Colony Gali 5 mein kachra aur naali 2 din se jaam hai, bahut badbu aa rahi hai",
    lang: "en-IN",
  },
];

export const SLOT_QUICK_SAMPLES: Record<
  SlotName | "confirm",
  VoiceSampleScenario[]
> = {
  category: INITIAL_VOICE_SAMPLES,
  summary: INITIAL_VOICE_SAMPLES,
  location: [
    {
      id: "loc-1",
      tag: "Hinglish",
      label: "📍 Shastri Nagar Ward 14",
      transcript: "Shastri Nagar Ward 14, Pani Tanki ke paas",
      lang: "hi-IN",
    },
    {
      id: "loc-2",
      tag: "English",
      label: "📍 Sector 22 Metro Gate 2",
      transcript: "Near Sector 22 Metro Gate 2, Noida",
      lang: "en-IN",
    },
  ],
  duration: [
    {
      id: "dur-1",
      tag: "Hinglish",
      label: "⏱️ 3 din se",
      transcript: "3 din se yeh samasya hai",
      lang: "hi-IN",
    },
  ],
  citizenName: [
    {
      id: "name-1",
      tag: "हिन्दी",
      label: "👤 मेरा नाम सुनीता देवी है",
      transcript: "मेरा नाम सुनीता देवी है",
      lang: "hi-IN",
    },
    {
      id: "name-2",
      tag: "Hinglish",
      label: "👤 Mera naam Arjun Verma hai",
      transcript: "Mera naam Arjun Verma hai",
      lang: "en-IN",
    },
  ],
  phone: [
    {
      id: "phone-1",
      tag: "Digits",
      label: "📱 9876543210",
      transcript: "Mera mobile number 9876543210 hai",
      lang: "hi-IN",
    },
    {
      id: "phone-skip",
      tag: "Skip",
      label: "⏭️ Number nahi dena",
      transcript: "Number skip kar dijiye",
      lang: "hi-IN",
    },
  ],
  confirm: [
    {
      id: "confirm-yes",
      tag: "Voice OK",
      label: "✅ Haan bhej do",
      transcript: "Haan bhej do",
      lang: "hi-IN",
    },
    {
      id: "confirm-edit",
      tag: "Voice Edit",
      label: "✏️ Nahi Ward 18 hai",
      transcript: "Nahi Ward 14 nahi Ward 18 hai",
      lang: "hi-IN",
    },
  ],
};
