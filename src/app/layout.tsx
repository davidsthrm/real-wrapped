import "./globals.css";
import { PageTransition } from "@/components/PageTransition";
import { TopBar } from "@/components/TopBar";
import { CommandPalette } from "@/components/CommandPalette";
import { TabBar } from "@/components/TabBar";
import { LaunchScreen } from "@/components/LaunchScreen";
import { DataGate } from "@/components/DataGate";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "real wrapped",
  description: "what does your music actually sound like? Your whole Spotify history, read in your browser.",
  appleWebApp: { capable: true, title: "real wrapped", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  viewportFit: "cover",
  // Like an app: fixed size, so iOS does not zoom into a search field and stay there
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen pb-[calc(3rem_+_var(--dock))] relative overflow-x-hidden font-sans text-base">
        <DataGate>
          <TopBar />
          <div className="relative z-10">
            <PageTransition>{children}</PageTransition>
          </div>
          <TabBar />
          <CommandPalette />
        </DataGate>
        <LaunchScreen />
      </body>
    </html>
  );
}
