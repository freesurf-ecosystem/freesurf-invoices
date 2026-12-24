import { supabase } from "./supabase";

// The "Last updated" date on the Terms page. Saved with each acceptance so we
// know which wording the person agreed to.
const TERMS_VERSION = "2026-11-15";

export type WelcomeStep = "terms" | "digest";

// Which welcome pages this account still has to answer. Answers live in the
// shared `consents` table, so someone who already agreed in another FreeSurf
// app isn't asked again. Throws if the lookup fails (e.g. offline).
export async function pendingWelcomeSteps(userId: string): Promise<WelcomeStep[]> {
  const { data, error } = await supabase
    .from("consents")
    .select("type")
    .eq("user_id", userId)
    .in("type", ["terms", "onboarding_digest"]);
  if (error) throw error;

  const answered = new Set((data ?? []).map((row) => row.type));
  const steps: WelcomeStep[] = [];
  if (!answered.has("terms")) steps.push("terms");
  if (!answered.has("onboarding_digest")) steps.push("digest");
  return steps;
}

async function saveAnswer(userId: string, type: string, version: string) {
  const { error } = await supabase.from("consents").insert({ user_id: userId, type, version });
  if (error) throw error;
}

export function acceptTerms(userId: string) {
  return saveAnswer(userId, "terms", TERMS_VERSION);
}

export type EmailChoices = { digest: boolean; ecosystem: boolean };

// The digest answer is saved last, so if a sign-up fails the page can be
// retried. Repeating a sign-up is safe: neither list creates duplicates.
export async function saveEmailChoices(userId: string, email: string, choices: EmailChoices) {
  if (choices.ecosystem) await joinEcosystemUpdates(email);
  if (choices.digest) await joinDigest(email);
  await saveAnswer(userId, "onboarding_digest", choices.digest ? "accepted" : "declined");
}

async function joinDigest(email: string) {
  const { data, error } = await supabase.functions.invoke("feedfree-create-signup", {
    body: { email, topics: [] },
  });
  if (error) throw error;
  if (data?.ok === false) throw new Error("Digest sign-up was not accepted");
}

// Goes through the main site, not straight to the `update_subscriptions` table,
// because the site adds the consent record and the unsubscribe link.
async function joinEcosystemUpdates(email: string) {
  const res = await fetch("https://free.surf/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, lists: ["ecosystem_updates"], source: "invoices_onboarding" }),
  });
  if (!res.ok) throw new Error(`Ecosystem sign-up failed (${res.status})`);
}
