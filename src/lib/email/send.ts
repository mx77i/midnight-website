import "server-only";
import type { EmailContent } from "./templates";

export type SendResult =
  | { status: "sent"; id?: string }
  | { status: "not_configured" }
  | { status: "failed"; error: string };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Sends a transactional email through Resend's HTTP API (no SDK dependency).
 * When RESEND_API_KEY / EMAIL_FROM are missing, nothing is sent and the caller is told so —
 * the dashboard then shows "email not configured" instead of pretending.
 */
export async function sendEmail(to: string, content: EmailContent, opts: { replyTo?: string | null } = {}): Promise<SendResult> {
  if (!isEmailConfigured()) return { status: "not_configured" };
  const endpoint = process.env.EMAIL_API_URL ?? "https://api.resend.com/emails";
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject: content.subject,
        html: content.html,
        text: content.text,
        ...(opts.replyTo || process.env.EMAIL_REPLY_TO ? { reply_to: opts.replyTo ?? process.env.EMAIL_REPLY_TO } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[email] send failed", res.status, body.slice(0, 300));
      return { status: "failed", error: `Email provider responded ${res.status}` };
    }
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    return { status: "sent", id: json.id };
  } catch (e) {
    console.error("[email] send error", e);
    return { status: "failed", error: "Could not reach the email provider" };
  }
}
