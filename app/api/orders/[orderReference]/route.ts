import { NextResponse } from "next/server";
import {
  getCustomerOrderDetailsByReference,
  syncPayMongoOrderStatus,
} from "@/lib/commerce";
import { getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";

type Context = { params: Promise<{ orderReference: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Authentication required.", code: "AUTHENTICATION_REQUIRED" },
        { status: 401 }
      );
    }

    const { orderReference } = await context.params;
    const url = new URL(request.url);
    const shouldSync = url.searchParams.get("sync") === "1";

    if (shouldSync) {
      const synced = await syncPayMongoOrderStatus({
        userId: ctx.user.id,
        orderReference,
        ipAddress: getClientIp(request),
      });
      if (!synced) {
        return NextResponse.json(
          { error: "Order not found." },
          { status: 404 }
        );
      }
      return NextResponse.json(
        {
          order: synced.order,
          license: synced.license,
          product: synced.product,
          checkoutUrl: synced.checkoutUrl,
        },
        { status: 200 }
      );
    }

    const details = await getCustomerOrderDetailsByReference(
      ctx.user.id,
      orderReference
    );
    if (!details) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        order: details.order,
        license: details.license,
        product: details.product,
        checkoutUrl: null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/orders/[orderReference] error:", error);
    return NextResponse.json(
      { error: "Unable to load order status right now." },
      { status: 500 }
    );
  }
}
