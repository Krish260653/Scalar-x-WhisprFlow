import { promises as fs } from "node:fs";
import path from "node:path";
import { SERVICE_CATEGORIES } from "@/lib/catalog";
import type {
  GrievanceDraft,
  ScriptDisplay,
  ServiceCategory,
  SubmittedGrievance,
} from "@/types/grievance";

const SEED_RECORDS: SubmittedGrievance[] = [
  {
    id: "JSV-2026-1042",
    category: "water",
    summary: "Main supply pipeline leaking near community water tank",
    location: "Indiranagar Ward 7, Near Water Tank",
    duration: "2 days",
    urgency: "urgent",
    citizenName: "Meena Sharma",
    phone: "9811223344",
    rawTranscripts: [
      "Indiranagar Ward 7 water tank ke paas 2 din se pipeline leak ho rahi hai",
    ],
    departmentEn: SERVICE_CATEGORIES.water.departmentEn,
    departmentHi: SERVICE_CATEGORIES.water.departmentHi,
    slaHours: SERVICE_CATEGORIES.water.slaHours,
    status: "In Progress",
    createdAt: "2026-11-27T08:15:00.000Z",
    languageUsed: "hinglish",
  },
  {
    id: "JSV-2026-1089",
    category: "electricity",
    summary: "3 streetlights non-functional near railway station exit",
    location: "Station Road Crossing, Ward 3",
    duration: "4 days",
    urgency: "normal",
    citizenName: "Harish Patel",
    phone: "9822334455",
    rawTranscripts: [
      "Station Road crossing ke paas 3 streetlight 4 din se band hain",
    ],
    departmentEn: SERVICE_CATEGORIES.electricity.departmentEn,
    departmentHi: SERVICE_CATEGORIES.electricity.departmentHi,
    slaHours: SERVICE_CATEGORIES.electricity.slaHours,
    status: "Assigned",
    createdAt: "2026-11-27T14:40:00.000Z",
    languageUsed: "hinglish",
  },
];

let writeQueue: Promise<unknown> = Promise.resolve();

function getDataFilePath(): string {
  const dir =
    process.env.JANSEVA_DATA_DIR || path.join(process.cwd(), ".data");
  return path.join(dir, "submissions.json");
}

async function ensureStoreFile(): Promise<string> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.access(filePath);
  } catch {
    await writeRecordsAtomic(filePath, SEED_RECORDS);
  }
  return filePath;
}

async function writeRecordsAtomic(
  filePath: string,
  records: SubmittedGrievance[]
): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(records, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function listSubmissions(): Promise<SubmittedGrievance[]> {
  const filePath = await ensureStoreFile();
  const raw = await fs.readFile(filePath, "utf8");
  const parsed = JSON.parse(raw) as SubmittedGrievance[];
  return [...parsed].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findSubmissionByQuery(
  query: string
): Promise<SubmittedGrievance | null> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;

  const records = await listSubmissions();
  const digitsOnly = normalized.replace(/\D/g, "");

  return (
    records.find((item) => {
      if (item.id.toLowerCase() === normalized) return true;
      if (digitsOnly.length >= 4 && item.id.toLowerCase().includes(digitsOnly)) {
        return true;
      }
      if (digitsOnly.length >= 6 && item.phone.includes(digitsOnly)) {
        return true;
      }
      return item.citizenName.toLowerCase().includes(normalized);
    }) ?? null
  );
}

function generateUniqueId(existing: SubmittedGrievance[]): string {
  const existingIds = new Set(existing.map((item) => item.id));
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = `JSV-${year}-${code}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `JSV-${year}-${Date.now().toString().slice(-4)}`;
}

export interface CreateSubmissionInput {
  draft: GrievanceDraft;
  languageUsed?: ScriptDisplay;
}

export async function createSubmission(
  input: CreateSubmissionInput
): Promise<SubmittedGrievance> {
  return enqueue(async () => {
    const filePath = await ensureStoreFile();
    const raw = await fs.readFile(filePath, "utf8");
    const existing = JSON.parse(raw) as SubmittedGrievance[];

    const category: ServiceCategory = input.draft.category ?? "welfare";
    const meta = SERVICE_CATEGORIES[category];

    const record: SubmittedGrievance = {
      id: generateUniqueId(existing),
      category,
      summary: input.draft.summary.trim(),
      location: input.draft.location.trim(),
      duration: input.draft.duration.trim() || "Reported today",
      urgency: input.draft.urgency || "normal",
      citizenName: input.draft.citizenName.trim() || "Citizen",
      phone: input.draft.phone.trim() || "Not shared",
      rawTranscripts: input.draft.rawTranscripts ?? [],
      departmentEn: meta.departmentEn,
      departmentHi: meta.departmentHi,
      slaHours: meta.slaHours,
      status: "Submitted",
      createdAt: new Date().toISOString(),
      languageUsed: input.languageUsed ?? "hinglish",
    };

    const updated = [record, ...existing];
    await writeRecordsAtomic(filePath, updated);
    return record;
  });
}
