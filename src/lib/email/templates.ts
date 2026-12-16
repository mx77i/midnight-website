import { SITE_URL } from "@/lib/env";

export type EmailContent = { subject: string; html: string; text: string };

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(heading: string, paragraphs: string[], footerNote?: string): string {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#d9d5ce;">${p}</p>`)
    .join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#08090B;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#08090B;">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<tr><td style="padding:0 0 32px;"><img src="${SITE_URL}/brand/777-car-club-lockup.png" width="150" alt="777 Car Club" style="display:block;width:150px;height:auto;border:0;"></td></tr>
<tr><td style="border-top:1px solid #D6B078;padding:32px 0 8px;">
<h1 style="margin:0 0 24px;font-size:22px;letter-spacing:-0.01em;font-weight:600;color:#F4F0E9;">${escapeHtml(heading)}</h1>
${body}
</td></tr>
<tr><td style="border-top:1px solid #292B2F;padding:24px 0 0;font-size:12px;line-height:1.6;color:#A1A3A7;">
${footerNote ? `${footerNote}<br>` : ""}777 Car Club · Dubai, UAE · A 777 Group company
</td></tr>
</table></td></tr></table></body></html>`;
}

function textVersion(heading: string, paragraphs: string[]) {
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return `${heading}\n\n${paragraphs.map(strip).join("\n\n")}\n\n— 777 Car Club, Dubai`;
}

function firstName(full: string) {
  return escapeHtml(full.trim().split(/\s+/)[0] ?? full);
}

export function applicationReceivedEmail(a: { fullName: string; reference: string }): EmailContent {
  const heading = "Application received";
  const p = [
    `Hi ${firstName(a.fullName)},`,
    `Thank you for applying to 777 Car Club. Your application is now under review. Every application is reviewed individually, and we will contact you using the details you provided.`,
    `Your reference: <strong style="color:#F4F0E9;letter-spacing:0.08em;">${escapeHtml(a.reference)}</strong>`,
    `Membership is complimentary. There is nothing else you need to do for now.`,
  ];
  return { subject: `777 Car Club — application received (${a.reference})`, html: layout(heading, p), text: textVersion(heading, p) };
}

export function applicationApprovedEmail(a: { fullName: string; instagramUrl?: string | null }): EmailContent {
  const heading = "Welcome to 777 Car Club";
  const p = [
    `Hi ${firstName(a.fullName)},`,
    `We are pleased to confirm that your membership application has been approved. Welcome to 777 Car Club.`,
    `Details of upcoming drives and meets are shared directly with members. Please take a moment to read the <a href="${SITE_URL}/rules" style="color:#F4F0E9;">Club Rules</a> before your first drive.`,
    a.instagramUrl ? `Follow 777 Car Club on <a href="${escapeHtml(a.instagramUrl)}" style="color:#F4F0E9;">Instagram</a> for announcements.` : "",
    `See you on the road.`,
  ].filter(Boolean);
  return { subject: "777 Car Club — your membership has been approved", html: layout(heading, p), text: textVersion(heading, p) };
}

export function applicationRejectedEmail(a: { fullName: string }): EmailContent {
  const heading = "Your application";
  const p = [
    `Hi ${firstName(a.fullName)},`,
    `Thank you for your interest in 777 Car Club and for taking the time to apply.`,
    `After careful review, we are unable to offer membership at this time. 777 Car Club is a small, curated community and we can only accept a limited number of members and vehicles.`,
    `We appreciate your passion and wish you many good drives.`,
  ];
  return { subject: "777 Car Club — your membership application", html: layout(heading, p), text: textVersion(heading, p) };
}

export function infoRequestedEmail(a: { fullName: string; reference: string; message: string; replyTo?: string | null }): EmailContent {
  const heading = "A little more information";
  const msg = escapeHtml(a.message).replace(/\n/g, "<br>");
  const p = [
    `Hi ${firstName(a.fullName)},`,
    `Thank you for applying to 777 Car Club. Before we can complete our review of application <strong style="color:#F4F0E9;">${escapeHtml(a.reference)}</strong>, we need a little more information:`,
    `<span style="display:block;border-left:2px solid #D6B078;padding-left:14px;color:#F4F0E9;">${msg}</span>`,
    a.replyTo ? `Please reply to this email or write to <a href="mailto:${escapeHtml(a.replyTo)}" style="color:#F4F0E9;">${escapeHtml(a.replyTo)}</a>.` : `Please reply to this email.`,
  ];
  return { subject: `777 Car Club — more information needed (${a.reference})`, html: layout(heading, p), text: textVersion(heading, p) };
}

export function adminNewApplicationEmail(a: {
  fullName: string; instagram: string; vehicle: string; reference: string; notListed: boolean; otherVehicle?: boolean; applicationId: string;
}): EmailContent {
  const heading = "New application";
  const p = [
    `<strong style="color:#F4F0E9;">${escapeHtml(a.fullName)}</strong> (@${escapeHtml(a.instagram)}) has applied.`,
    `Vehicle: ${escapeHtml(a.vehicle)}${a.otherVehicle ? " — <em>other / classic vehicle, review manually</em>" : a.notListed ? " — <em>not in the catalogue, review manually</em>" : ""}`,
    `Reference: ${escapeHtml(a.reference)}`,
    `<a href="${SITE_URL}/admin/applications/${a.applicationId}" style="display:inline-block;padding:12px 20px;background:#F4F0E9;color:#08090B;text-decoration:none;border-radius:6px;letter-spacing:0.08em;font-size:12px;text-transform:uppercase;">Review application</a>`,
  ];
  return { subject: `New 777 Car Club application — ${a.fullName}`, html: layout(heading, p, "You receive this because new-application notifications are on in Settings."), text: textVersion(heading, p) };
}
