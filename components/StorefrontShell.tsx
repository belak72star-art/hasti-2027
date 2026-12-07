"use client";

import React from "react";
import { Navbar } from "./Navbar";
import { MiniCartDrawer } from "./MiniCartDrawer";
import { Footer } from "./Footer";
import { useStorefront } from "./StorefrontProvider";

export function StorefrontShell({
  children,
  overlayHero = false,
}: {
  children: React.ReactNode;
  overlayHero?: boolean;
}) {
  const { appearance } = useStorefront();
  const hasSiteBg = Boolean(appearance.siteBgImageUrl);

  return (
    <div className="sfui relative min-h-screen flex flex-col bg-[var(--hasti-bg)] text-[var(--hasti-fg)]">
      {/* Optional global site background image controlled from Admin Panel */}
      {hasSiteBg && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${appearance.siteBgImageUrl})`,
            opacity: Math.max(0, Math.min(0.6, appearance.siteBgOpacity / 100)),
          }}
        />
      )}
      <Navbar overlayHero={overlayHero} />
      {/* MiniCart mounted exactly ONCE in layout chrome, never inside a route */}
      <MiniCartDrawer />
      <main className={`relative z-10 flex-1 ${overlayHero ? "" : "pt-20 md:pt-28"}`}>
        {children}
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
