import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import {
  reviewProductSubmission,
  type AdminReviewAction,
} from "@/lib/store";

type Context = { params: Promise<{ id: string }> };

const VALID_ACTIONS = new Set<AdminReviewAction>([
  "approve",
  "publish",
  "request_changes",
  "reject",
  "unpublish",
  "suspend",
  "archive",
]);

export async function PATCH(request: Request, context: Context) {
  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (!ctx.isAdmin) {
      return NextResponse.json(
        { error: "Administrator privileges required." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      action?: unknown;
      feedback?: unknown;
    } | null;

    const actionRaw =
      typeof body?.action === "string" ? body.action.trim() : "";
    const feedback =
      typeof body?.feedback === "string"
        ? body.feedback.trim().slice(0, 2000)
        : "";

    if (!VALID_ACTIONS.has(actionRaw as AdminReviewAction)) {
      return NextResponse.json(
        { error: "Unsupported moderation action." },
        { status: 400 }
      );
    }
    const action = actionRaw as AdminReviewAction;

    if (
      (action === "request_changes" ||
        action === "reject" ||
        action === "suspend") &&
      feedback.length < 5
    ) {
      return NextResponse.json(
        {
          error:
            "Please include administrative feedback (at least 5 characters) for this decision.",
        },
        { status: 400 }
      );
    }

    const product = await reviewProductSubmission({
      productId,
      adminUserId: ctx.user.id,
      action,
      feedback,
      ipAddress: getClientIp(request),
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/admin/products/[id]/review error:", error);
    return NextResponse.json(
      { error: "Unable to complete product review action right now." },
      { status: 500 }
    );
  }
}
