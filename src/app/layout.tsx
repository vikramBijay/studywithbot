import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lantern Village Study Room",
  description: "A cozy study room with friends",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="w-screen h-screen overflow-hidden bg-[#0a0a1a]">
        {children}
      </body>
    </html>
  );
}
