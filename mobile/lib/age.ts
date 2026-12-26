import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AgeRange from "expo-age-range";
import { Platform } from "react-native";

// What each group can do is listed in docs/AGE_GROUPS.md.
export type AgeGroup = "under13" | "13-15" | "16-17" | "adult" | "unknown";

const KEY = "freesurf_age_group";
const ASK_AGAIN_MS = 90 * 24 * 60 * 60 * 1000;

function toGroup({ lowerBound, upperBound }: AgeRange.AgeRangeResponse): AgeGroup {
  if (lowerBound === null && upperBound === null) return "unknown";
  const from = lowerBound ?? 0;
  if (from >= 18) return "adult";
  if (from >= 16) return "16-17";
  return from >= 13 ? "13-15" : "under13";
}

// The region setting alone misses people in California whose phone is set to, say, Spanish (Mexico).
function phoneMayBeInUS(): boolean {
  const { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return /[-_]US\b/i.test(locale) || timeZone === "America/Los_Angeles";
}

/** Null means the person was never really asked, so ask again on the next launch. */
async function askPhone(): Promise<AgeGroup | null> {
  if (Platform.OS === "ios") {
    // Before iOS 26 there is nothing to ask, and the package answers "18" for everyone.
    if (parseInt(String(Platform.Version), 10) < 26) return null;
    // Apple doesn't list every state yet, so also ask on any phone set to the US.
    const required = await AgeRange.isEligibleForAgeFeaturesAsync().catch(() => null);
    if (required !== true && !phoneMayBeInUS()) return null;
  } else {
    if (!__DEV__ && !phoneMayBeInUS()) return null;
    const status = await AgeRange.requestAgeSignalsAccessAsync();
    if (status === "NOT_SHARED") return "unknown";
    // VERIFICATION_REQUIRED: they still have to confirm their age in the Play Store.
    if (status !== "SHARED") return null;
  }
  return toGroup(await AgeRange.requestAgeRangeAsync({ threshold1: 13, threshold2: 16, threshold3: 18 }));
}

/**
 * The person's age group, from Apple or Google. We never ask for a birthday. The answer stays on
 * this phone: don't send it to our servers, crash reports, ads or analytics.
 */
export async function getAgeGroup(): Promise<AgeGroup> {
  if (__DEV__ && Platform.OS === "android") {
    // Google only answers for apps installed from Play, so dev builds choose an age to test with.
    const lowerBound = parseInt(process.env.EXPO_PUBLIC_TEST_AGE ?? "", 10);
    if (Number.isNaN(lowerBound)) return "unknown";
    AgeRange.setFakeAgeSignals({ ageSignalsStatus: "SHARED", lowerBound, upperBound: null });
    return (await askPhone()) ?? "unknown";
  }

  const saved = await AsyncStorage.getItem(KEY).then((json) => (json ? JSON.parse(json) : null)).catch(() => null);
  if (saved && Date.now() - saved.askedAt < ASK_AGAIN_MS) return saved.group;
  try {
    const group = await askPhone().catch((e) => {
      // They said no on iPhone. Accept that, don't ask on every launch.
      if (e?.code === "ERR_AGE_RANGE_USER_DECLINED") return "unknown" as const;
      throw e;
    });
    if (group === null) return saved?.group ?? "unknown";
    await AsyncStorage.setItem(KEY, JSON.stringify({ group, askedAt: Date.now() }));
    return group;
  } catch (e) {
    // Offline or no Google Play: keep the last answer and ask on the next launch.
    console.log("[Age] no answer:", e instanceof Error ? e.message : e);
    return saved?.group ?? "unknown";
  }
}

export const canHaveAccount = (group: AgeGroup) => group !== "under13";
export const canGetNewsletters = (group: AgeGroup) => group === "adult" || group === "unknown";
