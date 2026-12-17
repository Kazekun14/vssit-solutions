import { NextResponse } from "next/server";
import { updateCustomerProfileFields } from "@/lib/commerce";
import { verifySameOriginRequest } from "@/lib/csrf";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export async function PATCH(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin profile update requests are not allowed." },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(request, "account-profile", 15, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many profile update attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { error: "Invalid profile payload." },
        { status: 400 }
      );
    }

    const firstName = cleanString(body.firstName, 100);
    const lastName = cleanString(body.lastName, 100);
    const companyOrganization = cleanString(body.companyOrganization, 160);
    const contactNo = cleanString(body.contactNo, 40);

    if (firstName.length < 1 || lastName.length < 1) {
      return NextResponse.json(
        { error: "First name and last name are required." },
        { status: 400 }
      );
    }

    if (contactNo && !/^[+\d\s().-]{6,40}$/.test(contactNo)) {
      return NextResponse.json(
        { error: "Please enter a valid contact number." },
        { status: 400 }
      );
    }

    const updated = await updateCustomerProfileFields({
      userId: ctx.user.id,
      firstName,
      lastName,
      companyOrganization,
      contactNo,
      ipAddress: getClientIp(request),
    });

    if (!updated) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/account/profile error:", error);
    return NextResponse.json(
      { error: "Unable to update profile settings." },
      { status: 500 }
    );
  }
}
