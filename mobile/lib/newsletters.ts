import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const KEY = "freesurf_newsletters_answered";

export type NewsletterChoices = { digest: boolean; ecosystem: boolean };

// The page is shown once per phone, whatever the answer. If we can't tell, don't ask.
export async function newslettersAnswered(): Promise<boolean> {
  return AsyncStorage.getItem(KEY).then((value) => value !== null).catch(() => true);
}

export function rememberNewslettersAnswered() {
  AsyncStorage.setItem(KEY, "yes").catch(() => {});
}

export const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

// If one sign-up fails the page can be retried: neither list creates duplicates.
export async function joinNewsletters(email: string, choices: NewsletterChoices) {
  const address = email.trim();
  if (choices.ecosystem) await joinEcosystemUpdates(address);
  if (choices.digest) await joinDigest(address);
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
