import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CodeForge — Build apps by chatting with AI",
  description:
    "CodeForge turns a single sentence into a working web app. Describe your idea, watch it come to life with a live preview, refine it, and ship. Powered by AI.",
  keywords: [
    "AI app builder",
    "vibe coding",
    "code generation",
    "no-code",
    "CodeForge",
  ],
  openGraph: {
    title: "CodeForge — Build apps by chatting with AI",
    description:
      "Describe your idea, watch it come to life, refine, and ship. The AI app builder for everyone.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
