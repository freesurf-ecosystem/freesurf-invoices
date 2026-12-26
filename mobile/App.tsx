import * as Sentry from "@sentry/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";

// Called once we know the age group, so nothing is sent for someone under 13.
function startCrashReports() {
  Sentry.init({
    dsn: "https://2681c17429bc51f4bf11e6939f827279@o4511383545184256.ingest.us.sentry.io/4511383549575168",
    tracesSampleRate: 0.2,
    environment: __DEV__ ? "development" : "production",
    enabled: !__DEV__,
  });
}
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AuthScreen from "./screens/AuthScreen";
import DraftsScreen from "./screens/DraftsScreen";
import CreateInvoiceScreen from "./screens/CreateInvoiceScreen";
import InvoicesScreen from "./screens/InvoicesScreen";
import LanguageScreen from "./screens/LanguageScreen";
import NewsletterScreen from "./screens/NewsletterScreen";
import { AgeGroup, canGetNewsletters, canHaveAccount, getAgeGroup } from "./lib/age";
import { LanguageProvider, useLanguage } from "./lib/language";
import { supabase } from "./lib/supabase";
import { newslettersAnswered, rememberNewslettersAnswered } from "./lib/newsletters";

export type RootStackParamList = {
  CreateInvoice: { draftId?: string; draftPayload?: Record<string, unknown>; invoiceId?: string } | undefined;
  Drafts: undefined;
  Invoices: undefined;
  Auth: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function App() {
  const { t, choosing } = useLanguage();
  const [session, setSession] = useState<boolean | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [askNewsletters, setAskNewsletters] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(Boolean(data.session));
      setInitialized(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(Boolean(s));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const closeNewsletters = useCallback(() => {
    rememberNewslettersAnswered();
    setAskNewsletters(false);
  }, []);

  async function signOut() {
    // "local" keeps them signed in on other devices and in other FreeSurf apps.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    setSession(false);
  }

  function handleSignOut() {
    signOut().catch(() => Alert.alert(t.logOutFailed, t.checkConnection));
  }

  useEffect(() => {
    getAgeGroup().then((group) => {
      if (canHaveAccount(group)) startCrashReports();
      setAge(group);
    });
    newslettersAnswered().then((answered) => setAskNewsletters(!answered));
  }, []);

  // Under 13: invoices stay on the phone, with no account.
  useEffect(() => {
    if (!age || canHaveAccount(age) || !session) return;
    signOut()
      .then(() => Alert.alert(
        t.signedOut,
        t.signedOutAge,
      ))
      .catch((e) => console.log("[Age] sign out failed:", e?.message || e));
  }, [age, session]);

  if (!initialized) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f4f1ea" }}>
        <ActivityIndicator color="#0d6b61" />
      </View>
    );
  }

  const signInAllowed = !age || canHaveAccount(age);

  // No auth gate — app works fully without login. Sign in is optional for cloud sync.
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="CreateInvoice"
          screenOptions={{
            headerStyle: { backgroundColor: "#f4f1ea" },
            headerTintColor: "#0d6b61",
            headerTitleStyle: { fontWeight: "700" },
          }}
        >
          <Stack.Screen
            name="CreateInvoice"
            options={{ headerShown: false }}
          >
              {(props) => {
                const params = props.route.params;
                return (
                  <CreateInvoiceScreen
                    isLoggedIn={Boolean(session)}
                    onSignIn={signInAllowed ? () => props.navigation.navigate("Auth") : undefined}
                    onSignOut={() => setSession(false)}
                    onViewDrafts={() => props.navigation.navigate("Drafts")}
                    onViewInvoices={() => props.navigation.navigate("Invoices")}
                    loadDraftId={params?.draftId}
                    loadDraftPayload={params?.draftPayload}
                    loadInvoiceId={params?.invoiceId}
                  />
                );
              }}
          </Stack.Screen>
          <Stack.Screen
            name="Drafts"
            options={{ headerShown: false }}
          >
              {(props) => (
                <DraftsScreen
                  onOpenDraft={(draft) => props.navigation.navigate("CreateInvoice", { draftId: draft.id, draftPayload: draft.payload_json })}
                  onNewInvoice={() => props.navigation.navigate("CreateInvoice")}
                  onViewInvoices={() => props.navigation.navigate("Invoices")}
                  onSignIn={signInAllowed ? () => props.navigation.navigate("Auth") : undefined}
                  onSignOut={handleSignOut}
                  isLoggedIn={Boolean(session)}
                />
              )}
          </Stack.Screen>
          <Stack.Screen
            name="Invoices"
            options={{ headerShown: false }}
          >
              {(props) => (
                <InvoicesScreen
                  onNewInvoice={() => props.navigation.navigate("CreateInvoice")}
                  onDrafts={() => props.navigation.navigate("Drafts")}
                  onSignIn={signInAllowed ? () => props.navigation.navigate("Auth") : undefined}
                  onSignOut={handleSignOut}
                  isLoggedIn={Boolean(session)}
                  onEditInvoice={(id) => props.navigation.navigate("CreateInvoice", { invoiceId: id })}
                  onOpenLocalInvoice={(payload) => props.navigation.navigate("CreateInvoice", { draftPayload: payload })}
                />
              )}
          </Stack.Screen>
          <Stack.Screen
            name="Auth"
            options={{ headerShown: false }}
          >
              {(props) => (
                <AuthScreen onAuthenticated={() => { setSession(true); props.navigation.navigate("CreateInvoice"); }} onBack={() => props.navigation.goBack()} />
              )}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
      {/* After the language page, once the phone has answered about age. Hidden for under 18s. */}
      {askNewsletters && !choosing && age && canGetNewsletters(age) ? <NewsletterScreen onDone={closeNewsletters} /> : null}
      {choosing ? <LanguageScreen /> : null}
    </SafeAreaProvider>
  );
}

function AppWithLanguage() {
  return (
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}

export default Sentry.wrap(AppWithLanguage);
