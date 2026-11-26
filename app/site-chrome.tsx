"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import SiteHeader from "./site-header";

export default function SiteChrome({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const home = usePathname() === "/";
  return (
    <div className={home ? "site-layout workspace-layout" : "site-layout"}>
      {!home && <SiteHeader />}
      <div id="main-content" tabIndex={-1}>{children}</div>
      {!home && footer}
    </div>
  );
}
