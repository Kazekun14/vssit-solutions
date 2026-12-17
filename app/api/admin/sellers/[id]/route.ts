import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import { reviewSellerApplication } from "@/lib/store";

type Context = { params: Promise<{ id: string }> };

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
    const sellerProfileId = Number(id);
    if (!Number.isInteger(sellerProfileId) || sellerProfileId <= 0) {
      return NextResponse.json(
        { error: "Invalid seller profile ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      action?: unknown;
      feedback?: unknown;
    } | null;

    const action = typeof body?.action === "string" ? body.action.trim() : "";
    const feedback =
      typeof body?.feedback === "string" ? body.feedback.trim().slice(0, 2000) : "";

    if (action !== "approve" && action !== "reject" && action !== "suspend") {
      return NextResponse.json(
        { error: "Action must be approve, reject, or suspend." },
        { status: 400 }
      );
    }

    if ((action === "reject" || action === "suspend") && feedback.length < 5) {
      return NextResponse.json(
        {
          error:
            "Please provide clear administrative feedback (at least 5 characters) when rejecting or suspending a seller.",
        },
        { status: 400 }
      );
    }

    const updated = await reviewSellerApplication({
      sellerProfileId,
      adminUserId: ctx.user.id,
      action,
      feedback,
      ipAddress: getClientIp(request),
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Seller application not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ sellerProfile: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/admin/sellers/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update seller status right now." },
      { status: 500 }
    );
  }
}
