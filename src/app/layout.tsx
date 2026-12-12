import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import { Sidebar } from "@/components/shell/Sidebar";
import { FeedBanner } from "@/components/shell/FeedBanner";

export const metadata: Metadata = {
  title: "Trading Academy",
  description: "Learn to read the market before you risk real money. BTC, ETH and SOL on live Bybit data.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <div className="flex min-h-screen flex-wrap">
          <Suspense fallback={<div className="w-full bg-card md:w-[232px]" />}>
            <Sidebar />
          </Suspense>
          <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 px-5 pb-9 pt-7 md:px-8">
            <FeedBanner />
            {children}
            <footer className="text-xs text-caption">For learning only. Nothing here is financial advice. The portal reads public prices and cannot place a trade.</footer>
          </main>
        </div>
      </body>
    </html>
  );
}
