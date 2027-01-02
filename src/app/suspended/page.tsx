import Link from "next/link";

export default function SuspendedPage() {
  return (
    <section className="mx-auto mt-12 max-w-lg rounded-3xl bg-white p-8 shadow-sm">
      <h1 className="font-display text-3xl font-bold">Account access restricted</h1>
      <p className="mt-3 text-ink/70">This account cannot use Resolute while suspended. Your existing resolutions and journals have not been deleted.</p>
      <p className="mt-4 text-sm text-ink/70">If you believe this was a mistake, contact <a className="font-semibold text-spark underline" href="mailto:aaryanaditya217@gmail.com">aaryanaditya217@gmail.com</a> to request a review. You can sign out using the navigation dock.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">Return home</Link>
    </section>
  );
}
