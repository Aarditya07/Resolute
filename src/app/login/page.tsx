export default function Login() {
  return (
    <section className="mx-auto mt-10 max-w-sm rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Sign in to Resolute</h1>
      <p className="mt-1 text-sm text-ink/60">New here? Signing in creates your account.</p>
      <button type="button" className="mt-6 w-full rounded-full border-2 border-ink/20 py-2.5 font-semibold">
        Continue with Google
      </button>
      <p className="my-4 text-center text-xs text-ink/50">or use your email</p>
      <label htmlFor="email" className="text-sm font-medium">Email</label>
      <input id="email" type="email" placeholder="you@example.com" className="mt-1 w-full rounded-lg border border-ink/20 p-2.5" />
      <button type="button" className="mt-4 w-full rounded-full bg-ink py-2.5 font-semibold text-white">
        Send sign-in link
      </button>
    </section>
  );
}
