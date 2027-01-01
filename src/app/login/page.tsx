"use client";

import { useState } from "react";
import { isAuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

function emailError(error: unknown) {
  if (!isAuthError(error) || !error.status || error.name === "AuthRetryableFetchError") {
    return "Couldn’t reach the sign-in service. Check your connection and try again.";
  }
  if (error.status === 429) return "Email rate limit reached. Please wait before requesting another link.";
  switch (error.code) {
    case "email_address_not_authorized":
      return "This project can only email authorized addresses. Try a project team email or configure custom SMTP in Supabase.";
    case "email_address_invalid":
      return "Check your email address and try again.";
    case "signup_disabled":
      return "New account registration is disabled.";
    case "email_provider_disabled":
      return "Email sign-in is disabled.";
    default:
      return error.status >= 500
        ? "Supabase couldn’t send the email. Check the project’s Auth logs for delivery errors."
        : `Couldn’t request a link (HTTP ${error.status}). Please try again later.`;
  }
}

export default function Login({ searchParams }: { searchParams: { error?: string } }) {
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(
    searchParams.error === "callback"
      ? "Sign-in failed. Try again or open a fresh link in the same browser."
      : searchParams.error === "session" ? "We couldn’t verify your session. Please sign in again." : ""
  );

  async function signIn(method: "email" | "google", email = "") {
    if (pending) return;
    setPending(method);
    setError("");
    setSent(false);
    try {
      const { auth } = createClient();
      const redirectTo = new URL("/auth/callback", window.location.origin).href;
      if (method === "google") {
        const { error } = await auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
        if (error) throw error;
        return;
      }

      const { error } = await auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      setError(method === "google"
        ? "Couldn’t start Google sign-in. Please try email."
        : emailError(error));
    }
    setPending(null);
  }

  return (
    <section className="mx-auto mt-10 max-w-sm rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Sign in to Resolute</h1>
      <p className="mt-1 text-sm text-ink/60">New here? Signing in creates your account.</p>
      <button type="button" disabled={!!pending} onClick={() => signIn("google")} className="mt-6 w-full rounded-full border-2 border-ink/20 py-2.5 font-semibold">
        {pending === "google" ? "Opening Google…" : "Continue with Google"}
      </button>
      <p className="my-4 text-center text-xs text-ink/50">or use your email</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        signIn("email", event.currentTarget.email.value);
      }}>
        <label htmlFor="email" className="text-sm font-medium">Email</label>
        <input id="email" name="email" autoComplete="email" required disabled={!!pending} type="email" placeholder="you@example.com" className="mt-1 w-full rounded-lg border border-ink/20 p-2.5" />
        <button type="submit" disabled={!!pending} className="mt-4 w-full rounded-full bg-ink py-2.5 font-semibold text-white">
          {pending === "email" ? "Sending…" : "Send sign-in link"}
        </button>
      </form>
      {sent && <p role="status" className="mt-4 text-sm text-done">Check your inbox and spam folder. Open the newest link in this browser.</p>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </section>
  );
}
