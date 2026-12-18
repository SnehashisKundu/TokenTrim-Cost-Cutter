import type { Metadata } from "next";
import { Fraunces, Schibsted_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "TokenTrim by Meterline — Free LLM API Cost & Routing Audit",
  description:
    "Describe your production LLM workloads in plain English and get deterministic savings across model right-sizing, prompt caching, 24h batching, and smart routing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${fraunces.variable} ${schibsted.variable} ${jetbrains.variable}`}
    >
      <body className="font-[family-name:var(--font-schibsted)] antialiased">
        {children}
      </body>
    </html>
  );
}
