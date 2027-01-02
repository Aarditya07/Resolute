import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Existing imperative animation and hydration code predates React Compiler.
  // Keep its diagnostics visible without treating these newly introduced
  // compiler checks as build errors. Hooks correctness rules remain enabled.
  {
    files: [
      "src/components/{CRTWarp,Carousel,GooeyNav,MorphSlider}.tsx",
      "src/components/react-bits/{AnimatedList,HoloCard,MagicBento,StarBorder,Stepper}.tsx",
    ],
    rules: { "react-hooks/refs": "warn" },
  },
  {
    files: ["src/components/{AchievementCards,GoalCard,IntroHero,JournalTimestamp,PageTransition,ScrollReveal,SettingsForm}.tsx"],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "legacy/**"]),
]);
