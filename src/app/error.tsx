"use client";
export default function ErrorPage({reset}:{error:Error;reset:()=>void}) {
  return <section className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-7 shadow-sm"><h1 className="font-display text-2xl font-bold">Could not load Resolute</h1><p className="mt-2 text-sm text-ink/60">Something went wrong loading this page. Please try again.</p><button onClick={reset} className="mt-4 rounded-full bg-ink px-5 py-2 font-semibold text-white">Try again</button></section>;
}
