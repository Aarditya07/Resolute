"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import GooeyNav from "@/components/GooeyNav";

// Which dock item matches the current page
function indexFor(path: string) {
  if (path.startsWith("/dashboard") || path.startsWith("/goals")) return 1;
  if (path.startsWith("/circles")) return 2;
  if (path.startsWith("/settings")) return 3;
  if (path.startsWith("/login")) return 4;
  return 0;
}

export default function MenuDock() {
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 479px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const [signedIn, setSignedIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event, session) => {
      setSignedIn(!!session);
      if (event === "SIGNED_OUT" && indexFor(window.location.pathname) > 0 && window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function requestSignOut() {
    if (!signedIn || signingOut || confirmation.current?.open) return;
    setError(false);
    confirmation.current?.showModal();
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError(false);
    try {
      const { error } = await createClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      window.location.replace("/login");
    } catch {
      setError(true);
      setSigningOut(false);
    }
  }

  const items = [
    { label: "Home", href: "/" },
    { label: compact ? "Goals" : "My goals", href: "/dashboard" },
    { label: "Circles", href: "/circles" },
    { label: compact ? "Alerts" : "Reminders", href: "/settings" },
    signedIn ? { label: signingOut ? "Signing out…" : "Sign out" } : { label: "Sign in", href: "/login" },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
      <dialog ref={confirmation} aria-labelledby="signout-title" aria-describedby="signout-description"
        onCancel={e=>{if(signingOut)e.preventDefault();}}
        className="pointer-events-auto w-[min(90vw,25rem)] rounded-2xl bg-white p-6 text-ink shadow-xl backdrop:bg-ink/50">
        <h2 id="signout-title" className="font-display text-xl font-bold">Sign out of Resolute?</h2>
        <p id="signout-description" className="mt-2 text-sm text-ink/60">Your saved resolutions and journal will be waiting for you when you return.</p>
        {error&&<p role="alert" className="mt-3 text-sm text-red-700">Sign-out failed. Please try again.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" autoFocus disabled={signingOut} onClick={()=>confirmation.current?.close()} className="rounded-full border-2 border-ink/20 px-4 py-2 text-sm font-semibold disabled:opacity-50">Cancel</button>
          <button type="button" disabled={signingOut} onClick={signOut} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{signingOut?"Signing out…":"Sign out"}</button>
        </div>
      </dialog>
      <GooeyNav
        onChange={(_, item) => { if (!item.href) requestSignOut(); }}
        items={items}
        activeIndex={indexFor(pathname)}
        theme="dark"
        color="#F5B83D"
        colors={["#F5B83D", "#E8467C", "#0E9F8E"]}
        size={compact ? "sm" : "md"}
        particleCount={14}
        className="pointer-events-auto"
      />
    </div>
  );
}