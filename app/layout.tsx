import type { Metadata } from "next";
import "./globals.css";
import ScrollController from "@/components/ScrollController";
import Navbar from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "Product Space | University of Illinois",
  description: "Product Space at the University of Illinois",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased font-sans bg-[#e5e3e0] text-black">
        <ScrollController />
        <Navbar />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
