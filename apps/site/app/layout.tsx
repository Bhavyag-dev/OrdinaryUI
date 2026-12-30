import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  applicationName: "OrdinaryUI",
  title: { default: "OrdinaryUI — React components with character", template: "%s — OrdinaryUI" },
  description:
    "Explore interactive React components and illustrated backgrounds. Try live examples and copy the JavaScript, TypeScript or Tailwind CSS for your project.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <body id="top">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
