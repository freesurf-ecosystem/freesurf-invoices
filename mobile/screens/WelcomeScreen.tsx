import React, { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "../lib/language";
import { acceptTerms, saveEmailChoices, WelcomeStep } from "../lib/welcome";

const TERMS_URL = "https://free.surf/terms";
const PRIVACY_URL = "https://free.surf/privacy";
const DIGEST_URL = "https://feedfree.tech";

type Props = {
  userId: string;
  email: string;
  steps: WelcomeStep[];
  onDone: () => void;
  onDecline: () => Promise<void>;
};

// Shown once after someone signs in or creates an account, one page per step.
export default function WelcomeScreen({ userId, email, steps, onDone, onDecline }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [digest, setDigest] = useState(false);
  const [ecosystem, setEcosystem] = useState(false);
  const step = steps[index];

  // This sits on top of the app, so Android's back button must not move the
  // screens hidden underneath it.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  function next() {
    if (index + 1 < steps.length) setIndex(index + 1);
    else onDone();
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError(t.notSent);
    } finally {
      setBusy(false);
    }
  }

  const agree = () => run(async () => { await acceptTerms(userId); next(); });
  const decline = () => run(onDecline);
  const subscribe = () => run(async () => { await saveEmailChoices(userId, email, { digest, ecosystem }); next(); });
  // Never hold anyone up over a "no". If it doesn't save, we ask again next time.
  const skip = () => run(async () => { await saveEmailChoices(userId, email, { digest: false, ecosystem: false }).catch(() => {}); next(); });

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.inner, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 28 }]}
      >
        <Text style={styles.brand}>FreeSurf Invoices</Text>

        {step === "terms" ? (
          <>
            <Text style={styles.heading}>{t.welcome}</Text>
            <Text style={styles.body}>
              {t.welcomeBody}
            </Text>
            <Text style={styles.body}>{t.pleaseRead}</Text>
            <LinkRow label={t.termsOfUse} url={TERMS_URL} />
            <LinkRow label={t.privacyLink} url={PRIVACY_URL} />
          </>
        ) : (
          <>
            <Text style={styles.heading}>The FeedFree Digest</Text>
            <Text style={styles.body}>
              {t.digestIntro}
            </Text>
            <Text style={styles.body}>
              {t.digestBody}
            </Text>
            <LinkRow label={t.digestLink} url={DIGEST_URL} />
            <Checkbox
              label={t.digestBox}
              detail={t.digestDetail}
              checked={digest}
              onToggle={() => setDigest(!digest)}
              disabled={busy}
            />
            <Checkbox
              label={t.updatesBox}
              detail={t.updatesDetail}
              checked={ecosystem}
              onToggle={() => setEcosystem(!ecosystem)}
              disabled={busy}
            />
            <Text style={styles.note}>{t.bothOptional.replace("{email}", () => email)}</Text>
          </>
        )}

        <View style={styles.spacer} />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {step === "terms" ? (
          <>
            <Text style={styles.note}>
              {t.agreeNote}
            </Text>
            <Button label={t.agree} onPress={agree} busy={busy} primary />
            <Button label={t.notNow} onPress={decline} busy={busy} />
          </>
        ) : (
          <>
            <Button
              label={t.subscribe}
              onPress={subscribe}
              busy={busy}
              disabled={!digest && !ecosystem}
              primary
            />
            <Button label={t.noThanks} onPress={skip} busy={busy} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <Pressable style={styles.linkRow} onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={styles.linkLabel}>{label}</Text>
      <Text style={styles.linkArrow}>›</Text>
    </Pressable>
  );
}

type CheckboxProps = { label: string; detail: string; checked: boolean; onToggle: () => void; disabled: boolean };

function Checkbox({ label, detail, checked, onToggle, disabled }: CheckboxProps) {
  return (
    <Pressable
      style={styles.checkRow}
      onPress={onToggle}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <View style={styles.checkText}>
        <Text style={styles.checkLabel}>{label}</Text>
        <Text style={styles.note}>{detail}</Text>
      </View>
    </Pressable>
  );
}

type ButtonProps = { label: string; onPress: () => void; busy: boolean; disabled?: boolean; primary?: boolean };

function Button({ label, onPress, busy, disabled, primary }: ButtonProps) {
  const off = busy || Boolean(disabled);
  return (
    <Pressable
      style={[styles.button, primary && styles.buttonPrimary, off && styles.buttonOff]}
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
    >
      {busy && primary ? (
        <ActivityIndicator color="#fffdf8" />
      ) : (
        <Text style={[styles.buttonLabel, primary && styles.buttonLabelPrimary]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#f4f1ea" },
  inner: { flexGrow: 1, paddingHorizontal: 28, gap: 14 },
  brand: { fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#0d6b61" },
  heading: { fontSize: 28, fontWeight: "700", color: "#1f1a17" },
  body: { fontSize: 16, lineHeight: 24, color: "#1f1a17" },
  linkRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#d8cfc3", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  linkLabel: { fontSize: 15, fontWeight: "600", color: "#0d6b61" },
  linkArrow: { fontSize: 20, lineHeight: 22, color: "#0d6b61" },
  checkRow: { flexDirection: "row", gap: 12, paddingVertical: 4 },
  box: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: "#9a8f87",
    backgroundColor: "#fffdf8", alignItems: "center", justifyContent: "center",
  },
  boxChecked: { backgroundColor: "#0d6b61", borderColor: "#0d6b61" },
  tick: { color: "#fffdf8", fontSize: 14, lineHeight: 18, fontWeight: "700" },
  checkText: { flex: 1, gap: 2 },
  checkLabel: { fontSize: 15, lineHeight: 22, fontWeight: "600", color: "#1f1a17" },
  spacer: { flexGrow: 1, minHeight: 16 },
  note: { fontSize: 13, lineHeight: 19, color: "#675f58" },
  error: { fontSize: 14, color: "#9b2020" },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  buttonPrimary: { backgroundColor: "#0d6b61" },
  buttonOff: { opacity: 0.5 },
  buttonLabel: { fontSize: 15, fontWeight: "600", color: "#675f58" },
  buttonLabelPrimary: { color: "#fffdf8" },
});
