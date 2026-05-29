import type { Metadata } from "next";
import { SfProDisplay } from "sf-pro/display";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clash of Quirks",
  description:
    "Create quirky AI avatars, pick a forced side, and let them clash in a hilarious multiplayer improv comedy battle judged by Gemini AI!",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${SfProDisplay.className} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
