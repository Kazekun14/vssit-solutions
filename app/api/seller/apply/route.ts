import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import { submitSellerApplication } from "@/lib/store";

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanHttpUrl(value: unknown): string {
  const str = cleanString(value, 500);
  if (!str) return "";
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const limit = checkRateLimit(request, "seller-apply", 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many seller application attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Please sign in before applying to become a seller." },
        { status: 401 }
      );
    }

    if (!ctx.emailVerified && !ctx.isAdmin) {
      return NextResponse.json(
        {
          error:
            "Please verify your email address before submitting a seller application.",
          code: "EMAIL_NOT_VERIFIED",
        },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { error: "Invalid seller application payload." },
        { status: 400 }
      );
    }

    const publisherName = cleanString(body.publisherName, 140);
    const accountTypeRaw = cleanString(body.accountType, 24);
    const accountType =
      accountTypeRaw === "business" ? "business" : "individual";
    const companyName = cleanString(body.companyName, 160);
    const contactEmail = cleanString(body.contactEmail, 254).toLowerCase();
    const contactNumber = cleanString(body.contactNumber, 40);
    const countryRegion = cleanString(body.countryRegion, 100);
    const rawWebsite = cleanString(body.websiteUrl, 500);
    const websiteUrl = cleanHttpUrl(rawWebsite);
    const description = cleanString(body.description, 2000);
    const agreementAccepted = body.agreementAccepted === true;

    if (publisherName.length < 2) {
      return NextResponse.json(
        { error: "Developer / Publisher Name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (accountType === "business" && companyName.length < 2) {
      return NextResponse.json(
        { error: "Company / Organization Name is required for Business accounts." },
        { status: 400 }
      );
    }
    if (!contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid contact email address." },
        { status: 400 }
      );
    }
    if (!contactNumber || !/^[+\d\s().-]{6,40}$/.test(contactNumber)) {
      return NextResponse.json(
        { error: "Please enter a valid contact number." },
        { status: 400 }
      );
    }
    if (countryRegion.length < 2) {
      return NextResponse.json(
        { error: "Please enter your country or region." },
        { status: 400 }
      );
    }
    if (rawWebsite && !websiteUrl) {
      return NextResponse.json(
        { error: "Website or Portfolio URL must start with http:// or https://." },
        { status: 400 }
      );
    }
    if (!agreementAccepted) {
      return NextResponse.json(
        { error: "You must accept the VisualSec Seller Agreement to apply." },
        { status: 400 }
      );
    }

    const result = await submitSellerApplication({
      userId: ctx.user.id,
      publisherName,
      accountType,
      companyName,
      contactEmail,
      contactNumber,
      countryRegion,
      websiteUrl,
      description,
      ipAddress: getClientIp(request),
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json({ sellerProfile: result.profile }, { status: 201 });
  } catch (error) {
    console.error("POST /api/seller/apply error:", error);
    return NextResponse.json(
      { error: "Unable to submit seller application right now." },
      { status: 500 }
    );
  }
}
