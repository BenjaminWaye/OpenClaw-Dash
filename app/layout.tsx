import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";
import { ConvexClientProvider } from "./convex-client-provider";

export const metadata: Metadata = {
  title: "OpenClaw Dash",
  description: "Mission dashboard powered by Convex"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ConvexClientProvider>
          <Nav />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
