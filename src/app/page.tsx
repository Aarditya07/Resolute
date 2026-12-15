import Link from "next/link";
import FeatureCarousel from "@/components/FeatureCarousel";
import IntroHero from "@/components/IntroHero";
import NewYearCountdown from "@/components/NewYearCountdown";
import ScrollReveal from "@/components/ScrollReveal";

export default function Home() {
  return (
    <>
      <IntroHero />

      <section className="py-24">
        <ScrollReveal baseOpacity={0.15} baseRotation={2} blurStrength={4} textClassName="text-white">
          Every January we promise ourselves a better year, and by February most of those promises are quietly
          forgotten. Resolute is built to change that. Write down your resolutions and break each one into daily or
          weekly check-ins. Tap once whenever you do the thing, add a few lines about how it went, and watch your
          streaks and progress grow. Get reminded before a streak slips. Then bring your friends in: join a circle,
          take on the same challenge together, share your progress, and nudge each other when someone goes quiet.
        </ScrollReveal>
      </section>

      <NewYearCountdown />

      <FeatureCarousel />

      <section className="mt-24 rounded-2xl bg-ink p-8 text-center text-white">
        <h2 className="font-display text-2xl font-bold">Ready to start your year?</h2>
        <Link href="/login" className="mt-5 inline-block rounded-full bg-spark px-8 py-3 font-semibold text-white">
          Sign in to get started
        </Link>
      </section>
    </>
  );
}