import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const faviconSvg = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><linearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'><stop offset='0%25' style='stop-color:%23059669'/><stop offset='100%25' style='stop-color:%23d97706'/></linearGradient></defs><rect width='100' height='100' rx='20' fill='url(%23g)'/><text x='50' y='68' font-size='50' text-anchor='middle' fill='white' font-family='serif' font-weight='bold'>R</text></svg>`;

export const metadata: Metadata = {
  title: "RestaurantOS — Complete Restaurant Management System",
  description:
    "Full-featured POS terminal, kitchen display system, back-office admin, and customer-facing app. Manage orders, inventory, staff, and reservations all in one place.",
  keywords: [
    "restaurant",
    "POS",
    "point of sale",
    "kitchen display",
    "KDS",
    "management",
    "ordering",
    "inventory",
    "reservations",
  ],
  authors: [{ name: "RestaurantOS" }],
  applicationName: "RestaurantOS",
  icons: {
    icon: faviconSvg,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
