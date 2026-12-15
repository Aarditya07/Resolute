"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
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

  const items = [
    { label: "Home", href: "/" },
    { label: compact ? "Goals" : "My goals", href: "/dashboard" },
    { label: "Circles", href: "/circles" },
    { label: compact ? "Alerts" : "Reminders", href: "/settings" },
    { label: "Sign in", href: "/login" },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
      <GooeyNav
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