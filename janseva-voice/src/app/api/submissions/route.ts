import { NextRequest, NextResponse } from "next/server";
import { SERVICE_CATEGORIES } from "@/lib/catalog";
import {
  createSubmission,
  findSubmissionByQuery,
  listSubmissions,
} from "@/lib/store/submissionsStore";
import type { GrievanceDraft, ScriptDisplay } from "@/types/grievance";

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (query) {
      const match = await findSubmissionByQuery(query);
      return NextResponse.json({
        submissions: match ? [match] : [],
        match,
      });
    }
    const submissions = await listSubmissions();
    return NextResponse.json({ submissions });
  } catch (error) {
    console.error("GET /api/submissions failed:", error);
    return NextResponse.json(
      { error: "Unable to read submissions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      draft?: GrievanceDraft;
      languageUsed?: ScriptDisplay;
    };

    const draft = body.draft;
    if (!draft) {
      return NextResponse.json(
        { error: "Missing grievance draft payload" },
        { status: 400 }
      );
    }

    if (!draft.summary?.trim() || !draft.location?.trim()) {
      return NextResponse.json(
        {
          error:
            "Summary and location are required before submitting a citizen request.",
        },
        { status: 400 }
      );
    }

    if (draft.category && !(draft.category in SERVICE_CATEGORIES)) {
      return NextResponse.json(
        { error: "Unsupported service category" },
        { status: 400 }
      );
    }

    const submission = await createSubmission({
      draft,
      languageUsed: body.languageUsed,
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    console.error("POST /api/submissions failed:", error);
    return NextResponse.json(
      { error: "Unable to save submission" },
      { status: 500 }
    );
  }
}
