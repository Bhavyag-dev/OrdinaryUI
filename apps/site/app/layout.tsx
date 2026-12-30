import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  applicationName: "OrdinaryUI",
  title: { default: "OrdinaryUI — Nothing ordinary about it.", template: "%s — OrdinaryUI" },
  description:
    "An open-source collection of interactive React components for everyday interfaces. Explore working examples and copy the source.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
