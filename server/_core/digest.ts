import { calculateMatchScore } from "../../shared/dealflow";
import { createEmailEvent, getSubscriptionStatus, hasEmailEvent, listApprovedLeadsSince, listDigestUsers } from "../db";
import { ENV } from "./env";

const EVENT_TYPE = "daily_digest";

type DigestResult = { users: number; sent: number; skipped: number; failed: number };

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);

export async function sendDailyDigest(since = new Date(Date.now() - 24 * 60 * 60 * 1000)): Promise<DigestResult> {
  if (!ENV.resendApiKey) throw new Error("RESEND_API_KEY is not configured.");
  const [users, leads] = await Promise.all([listDigestUsers(), listApprovedLeadsSince(since)]);
  if (!users || !leads) throw new Error("Database is unavailable.");
  const result: DigestResult = { users: users.length, sent: 0, skipped: 0, failed: 0 };

  for (const entry of users) {
    const { user, preferences } = entry;
    if (!user.email || !preferences.notifyEnabled || !["active", "trialing"].includes(await getSubscriptionStatus(user.id))) { result.skipped++; continue; }
    const matched = [];
    for (const lead of leads) {
      if (await hasEmailEvent(user.id, lead.id, EVENT_TYPE)) continue;
      const score = calculateMatchScore({ title: lead.title, summary: lead.summary ?? "", requirements: Array.isArray(lead.requirements) ? lead.requirements as string[] : [], topics: Array.isArray(lead.matchTopics) ? lead.matchTopics as string[] : [], location: lead.location ?? "", budget: lead.budgetText ?? "" }, { niche: preferences.niche, keywords: Array.isArray(preferences.keywords) ? preferences.keywords as string[] : [], locations: Array.isArray(preferences.locations) ? preferences.locations as string[] : [], notifyEnabled: preferences.notifyEnabled });
      if (score >= 50) matched.push({ lead, score });
    }
    if (!matched.length) { result.skipped++; continue; }
    const html = `<h1>${matched.length} new opportunities for ${escapeHtml(preferences.niche)}</h1>${matched.map(({ lead, score }) => `<article><h2>${escapeHtml(lead.title)}</h2><p><strong>${escapeHtml(lead.organization)}</strong> · ${escapeHtml(lead.budgetText ?? "Budget not specified")} · Match ${score}%</p><p>${escapeHtml(lead.summary ?? "")}</p><p><a href="${ENV.appUrl}/leads/lead-${lead.id}">View opportunity</a></p></article>`).join("")}<p><a href="${ENV.appUrl}/settings/preferences">Manage notification settings</a></p>`;
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${ENV.resendApiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: ENV.emailFrom, to: [user.email], subject: `${matched.length} new opportunities for ${preferences.niche}`, html }) });
    if (!response.ok) { result.failed++; continue; }
    for (const { lead } of matched) await createEmailEvent({ userId: user.id, leadId: lead.id, type: EVENT_TYPE });
    result.sent++;
  }
  return result;
}