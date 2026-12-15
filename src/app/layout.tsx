import "./globals.css";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import MenuDock from "@/components/MenuDock";
//import PageTransition from "@/components/PageTransition";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: "Resolute",
  description: "Set your resolutions, check in daily, and keep going with friends.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="bg-mist font-sans text-ink antialiased">
        <main className="mx-auto max-w-5xl px-5 pb-32 pt-6">{children}</main>
        <MenuDock />
        
      </body>
    </html>
  );
}