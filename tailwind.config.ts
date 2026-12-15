import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { mist: "#EEF2F7", ink: "#12233F", done: "#0E9F8E", spark: "#E8467C", sun: "#F5B83D" },
      fontFamily: { display: ["var(--font-display)"], sans: ["var(--font-body)"] },
    },
  },
  plugins: [],
};
export default config;
