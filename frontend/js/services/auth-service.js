import {
  getCurrentNormalizedUser,
  getPublicAuthSettings,
  getSupabaseClient,
  getSupabaseInitializationError,
  initSupabase,
  isNativePlatform,
  isSupabaseConfigured,
  normalizeSupabaseUser,
  setCachedSession,
  setCurrentNormalizedUser
} from "../supabase.js?v=20261214-12";
import { clearApiCache } from "./api-service.js?v=20261214-12";

async function requireSupabaseAuthClient() {
  const client = getSupabaseClient() || await initSupabase();
  if (!client) {
    if (getSupabaseInitializationError()) {
      throw new Error("Supabase could not connect. Check your internet connection and Supabase environment settings.");
    }
    throw new Error("Supabase Authentication is not configured yet. Set SUPABASE_URL and SUPABASE_ANON_KEY on the server.");
  }
  return client;
}

function getWebRedirectUrl() {
  return `${window.location.origin}/`;
}

function getAuthRedirectUrl() {
  if (isNativePlatform) {
    return getPublicAuthSettings().androidRedirectUrl || "com.careeros.aicareerroadmap://auth/callback";
  }
  return getWebRedirectUrl();
}

export function listenToAuth(callback, onPasswordRecovery = null) {
  let unsubscribe = () => {};
  let active = true;
  let initialEmitted = false;
  let lastEmittedUid = undefined;

  void initSupabase().then(async (client) => {
    if (!active) return;
    if (!client) {
      callback(null, "UNCONFIGURED");
      return;
    }

    // Reuse the session already restored inside initSupabase() without a duplicate getSession() call
    const initialUser = getCurrentNormalizedUser();
    initialEmitted = true;
    lastEmittedUid = initialUser?.uid || null;
    callback(initialUser, "INITIAL_SESSION");

    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setCachedSession(session || null);
      const normalized = session?.user ? normalizeSupabaseUser(session.user, session) : null;
      setCurrentNormalizedUser(normalized, session || null);

      if (event === "PASSWORD_RECOVERY" && typeof onPasswordRecovery === "function") {
        onPasswordRecovery(normalized);
      }

      // Skip redundant INITIAL_SESSION fired right after subscription when uid hasn't changed
      if (event === "INITIAL_SESSION" && initialEmitted && (normalized?.uid || null) === lastEmittedUid) {
        return;
      }

      // TOKEN_REFRESHED only updates the cached access token; no need to re-provision or re-render the app
      if (event === "TOKEN_REFRESHED" && normalized?.uid && normalized.uid === lastEmittedUid) {
        callback(normalized, event);
        return;
      }

      if (event === "SIGNED_OUT") {
        clearApiCache();
      }

      lastEmittedUid = normalized?.uid || null;
      callback(normalized, event);
    });
    unsubscribe = () => data?.subscription?.unsubscribe();
  });

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function signIn(email, password) {
  const client = await requireSupabaseAuthClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: String(email || "").trim(),
    password: String(password || "")
  });
  if (error) throw error;
  const user = normalizeSupabaseUser(data.user, data.session);
  setCurrentNormalizedUser(user, data.session);
  return { user, session: data.session };
}

export async function signInWithGoogle() {
  const client = await requireSupabaseAuthClient();
  const redirectTo = getAuthRedirectUrl();

  if (isNativePlatform) {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account"
        }
      }
    });
    if (error) throw error;
    if (!data?.url) {
      throw new Error("Could not create the Supabase Google sign-in URL.");
    }
    const browserPlugin = globalThis.Capacitor?.Plugins?.Browser;
    if (browserPlugin && typeof browserPlugin.open === "function") {
      await browserPlugin.open({ url: data.url });
    } else {
      window.location.assign(data.url);
    }
    return { redirected: true, native: true };
  }

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        prompt: "select_account"
      }
    }
  });
  if (error) throw error;
  return { redirected: true, url: data?.url || null };
}

export async function registerAccount(email, password, displayName) {
  const client = await requireSupabaseAuthClient();
  const cleanName = String(displayName || "").trim();
  const { data, error } = await client.auth.signUp({
    email: String(email || "").trim(),
    password: String(password || ""),
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      data: {
        display_name: cleanName,
        full_name: cleanName
      }
    }
  });
  if (error) throw error;
  const user = data?.session?.user ? normalizeSupabaseUser(data.session.user, data.session) : null;
  if (user) {
    setCurrentNormalizedUser(user, data.session);
  }
  return {
    user,
    session: data.session || null,
    needsEmailVerification: Boolean(data?.user && !data?.session)
  };
}

export async function sendPasswordReset(email) {
  const client = await requireSupabaseAuthClient();
  const { error } = await client.auth.resetPasswordForEmail(String(email || "").trim(), {
    redirectTo: getAuthRedirectUrl()
  });
  if (error) throw error;
  return true;
}

export async function updateAccountPassword(newPassword) {
  const client = await requireSupabaseAuthClient();
  const { error } = await client.auth.updateUser({
    password: String(newPassword || "")
  });
  if (error) throw error;
  return true;
}

export async function signOut({ localOnly = false } = {}) {
  const client = await requireSupabaseAuthClient();
  const { error } = localOnly
    ? await client.auth.signOut({ scope: "local" })
    : await client.auth.signOut();
  clearApiCache();
  setCurrentNormalizedUser(null, null);
  if (error && !localOnly) throw error;
  return true;
}

export async function updateAccountProfile(_user, displayName) {
  const client = await requireSupabaseAuthClient();
  const cleanName = String(displayName || "").trim();
  const { data, error } = await client.auth.updateUser({
    data: {
      display_name: cleanName,
      full_name: cleanName
    }
  });
  if (error) throw error;
  if (data?.user) {
    const normalized = normalizeSupabaseUser(data.user);
    setCurrentNormalizedUser(normalized);
  }
}

export function isAuthAvailable() {
  return isSupabaseConfigured();
}
