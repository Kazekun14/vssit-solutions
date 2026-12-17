import "server-only";

export interface JsonEmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  metadata?: Record<string, string>;
}

export interface JsonEmailResult {
  ok: boolean;
  delivered: boolean;
  configured: boolean;
  statusCode?: number;
  error?: string;
}

/**
 * Returns true when an outbound HTTP/JSON email endpoint is configured.
 * Replaces legacy SMTP configuration (`EMAIL_API_URL` + optional `EMAIL_API_KEY`).
 */
export function isEmailApiConfigured(): boolean {
  return Boolean(process.env.EMAIL_API_URL?.trim());
}

function getDefaultFromAddress(): string {
  return (
    process.env.EMAIL_FROM?.trim() || "VisualSec <noreply@visualsec.solutions>"
  );
}

/**
 * Sends a transactional email over HTTP using a JSON request body.
 * Works with standard JSON email APIs (Resend, Brevo, Postmark, SendGrid,
 * or an internal VisualSec HTTP/JSON mail service).
 */
export async function sendJsonEmail(
  payload: JsonEmailPayload
): Promise<JsonEmailResult> {
  const apiUrl = process.env.EMAIL_API_URL?.trim();
  if (!apiUrl) {
    return {
      ok: true,
      delivered: false,
      configured: false,
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const apiKey = process.env.EMAIL_API_KEY?.trim();
  if (apiKey) {
    const authHeader = process.env.EMAIL_API_KEY_HEADER?.trim();
    if (authHeader) {
      headers[authHeader] = apiKey;
    } else {
      headers.Authorization = `Bearer ${apiKey}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        from: getDefaultFromAddress(),
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
        ...(payload.metadata ? { metadata: payload.metadata } : {}),
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        delivered: false,
        configured: true,
        statusCode: response.status,
        error: `Email JSON API responded with HTTP ${response.status}.`,
      };
    }

    return {
      ok: true,
      delivered: true,
      configured: true,
      statusCode: response.status,
    };
  } catch (error) {
    return {
      ok: false,
      delivered: false,
      configured: true,
      error:
        error instanceof Error
          ? error.message
          : "Network error while calling email JSON API.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  firstName?: string | null;
  token: string;
  expiresAt: string;
}): Promise<JsonEmailResult> {
  const greeting = params.firstName?.trim()
    ? `Hi ${params.firstName.trim()},`
    : "Hi,";

  const text = [
    greeting,
    "",
    "Use the verification code below to confirm your VisualSec account email address:",
    "",
    params.token,
    "",
    `This code expires at ${new Date(params.expiresAt).toUTCString()}.`,
    "",
    "If you did not request this code, you can safely ignore this message.",
    "— VisualSec",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333333; max-width: 520px; margin: 0 auto; padding: 24px;">
      <p style="font-size: 15px; line-height: 1.6; margin: 0 0 12px;">${greeting}</p>
      <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">Use the verification code below to confirm your <strong>VisualSec</strong> account email address:</p>
      <div style="background: #EEF4FD; border: 1px solid #d6e5f3; border-radius: 6px; padding: 14px 16px; font-family: monospace; font-size: 15px; font-weight: 700; letter-spacing: 0.04em; color: #333333; word-break: break-all;">
        ${params.token}
      </div>
      <p style="font-size: 12px; color: #526477; margin: 16px 0 0;">This code expires at ${new Date(params.expiresAt).toUTCString()}. If you did not request this, you can safely ignore this message.</p>
    </div>
  `.trim();

  return sendJsonEmail({
    to: params.to,
    subject: "Confirm your VisualSec email address",
    text,
    html,
    metadata: {
      type: "email_verification",
    },
  });
}
