import React, { useEffect } from "react";
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "../lib/language";
import { LANGS } from "../lib/strings";

// Shown on the first launch, with the phone's language already picked, and from the menu.
export default function LanguageScreen() {
  const insets = useSafeAreaInsets();
  const { lang, t, setLang, closeChooser } = useLanguage();

  // This sits on top of the app, so Android's back button closes it instead of moving the screens underneath.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { closeChooser(); return true; });
    return () => sub.remove();
  }, [closeChooser]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.inner, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 28 }]}>
        <Text style={styles.brand}>FreeSurf Invoices</Text>
        <Text style={styles.heading}>{t.chooseLanguage}</Text>
        <Text style={styles.note}>{t.chooseLanguageNote}</Text>
        <View style={styles.list} accessibilityRole="radiogroup">
          {LANGS.map(({ code, name }) => (
            <Pressable
              key={code}
              style={[styles.row, code === lang && styles.rowActive]}
              onPress={() => setLang(code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: code === lang }}
            >
              <Text style={[styles.name, code === lang && styles.nameActive]}>{name}</Text>
              {code === lang ? <Text style={styles.tick}>✓</Text> : null}
            </Pressable>
          ))}
        </View>
        <View style={styles.spacer} />
        <Pressable style={styles.button} onPress={closeChooser} accessibilityRole="button">
          <Text style={styles.buttonLabel}>{t.continue}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#f4f1ea" },
  inner: { flexGrow: 1, paddingHorizontal: 28, gap: 14 },
  brand: { fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#0d6b61" },
  heading: { fontSize: 28, fontWeight: "700", color: "#1f1a17" },
  note: { fontSize: 15, lineHeight: 22, color: "#675f58" },
  list: { gap: 10, marginTop: 6 },
  row: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#fffdf8", borderWidth: 1, borderColor: "#d8cfc3", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  rowActive: { borderColor: "#0d6b61" },
  name: { fontSize: 16, color: "#1f1a17" },
  nameActive: { fontWeight: "700", color: "#0d6b61" },
  tick: { fontSize: 16, fontWeight: "700", color: "#0d6b61" },
  spacer: { flexGrow: 1, minHeight: 16 },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: "center", backgroundColor: "#0d6b61" },
  buttonLabel: { fontSize: 15, fontWeight: "600", color: "#fffdf8" },
});
