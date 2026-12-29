import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import "./globals.css";
import { Theme } from "../features/language";

export const metadata: Metadata = {
  metadataBase: new URL("https://whohad.vercel.app"),
  openGraph: { type: "website", siteName: "WhoHad" },
  twitter: { card: "summary_large_image" },
  referrer: "no-referrer",
  title: "WhoHad | Split the bill",
  description: "Split restaurant bills by item or evenly, including shared dishes and surcharges.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="bg-background font-sans text-foreground">
        <Theme />
        {children}
      </body>
    </html>
  );
}
