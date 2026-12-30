"use client";

import dynamic from "next/dynamic";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";

const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((module) => module.Agentation), { ssr: false })
    : null;

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      storageKey="ordinary-theme"
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      {Agentation && process.env.NEXT_PUBLIC_AGENTATION_ENDPOINT && (
        <Agentation appName="OrdinaryUI" endpoint={process.env.NEXT_PUBLIC_AGENTATION_ENDPOINT} />
      )}
    </ThemeProvider>
  );
}
