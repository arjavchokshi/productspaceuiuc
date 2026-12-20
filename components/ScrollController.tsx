"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function ScrollController() {
  const pathname = usePathname();

  // Scroll to top immediately on route change
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
