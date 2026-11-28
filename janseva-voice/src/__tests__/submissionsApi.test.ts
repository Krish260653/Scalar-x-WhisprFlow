import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/submissions/route";
import { POST as interpretPost } from "@/app/api/voice/interpret/route";
import { createEmptyDraft } from "@/lib/catalog";

describe("submissions and voice API routes", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "janseva-test-"));
    process.env.JANSEVA_DATA_DIR = tmpDir;
  });

  afterEach(async () => {
    delete process.env.JANSEVA_DATA_DIR;
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("lists seeded records and creates & retrieves a new civic submission", async () => {
    const initialRes = await GET(
      new NextRequest("http://localhost:3000/api/submissions")
    );
    expect(initialRes.status).toBe(200);
    const initialBody = (await initialRes.json()) as {
      submissions: Array<{ id: string }>;
    };
    expect(initialBody.submissions.length).toBeGreaterThanOrEqual(2);

    const invalidRes = await POST(
      new NextRequest("http://localhost:3000/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft: createEmptyDraft() }),
      })
    );
    expect(invalidRes.status).toBe(400);

    const validRes = await POST(
      new NextRequest("http://localhost:3000/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft: {
            category: "water",
            summary: "Water pipeline broken for 3 days",
            location: "Shastri Nagar Ward 14",
            duration: "3 din se",
            urgency: "urgent",
            citizenName: "Ramesh Kumar",
            phone: "9876543210",
            rawTranscripts: ["Shastri Nagar Ward 14 paani nahi aa raha"],
          },
          languageUsed: "hi",
        }),
      })
    );

    expect(validRes.status).toBe(201);
    const createdBody = (await validRes.json()) as {
      submission: { id: string; departmentEn: string; status: string };
    };
    expect(createdBody.submission.id).toMatch(/^JSV-\d{4}-\d{4}$/);
    expect(createdBody.submission.departmentEn).toBe("Municipal Jal Board");
    expect(createdBody.submission.status).toBe("Submitted");

    const lookupRes = await GET(
      new NextRequest(
        `http://localhost:3000/api/submissions?q=${createdBody.submission.id}`
      )
    );
    const lookupBody = (await lookupRes.json()) as {
      match: { id: string } | null;
    };
    expect(lookupBody.match?.id).toBe(createdBody.submission.id);
  });

  it("interprets voice turns via POST /api/voice/interpret", async () => {
    const res = await interpretPost(
      new NextRequest("http://localhost:3000/api/voice/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: "Gandhi Colony Gali 5 mein kachra aur naali 2 din se jaam hai",
          currentDraft: createEmptyDraft(),
          stage: "listen",
          pendingSlot: null,
          languageMode: "auto",
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      draft: { category: string; location: string };
      engineUsed: string;
      pendingSlot: string;
    };
    expect(body.engineUsed).toBe("built-in");
    expect(body.draft.category).toBe("sanitation");
    expect(body.draft.location).toContain("Gandhi Colony Gali 5");
    expect(body.pendingSlot).toBe("citizenName");
  });
});
