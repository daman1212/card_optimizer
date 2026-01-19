import type { Metadata } from "next";
import AuthBar from "./components/AuthBar";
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
  title: "Card Optimizer",
  description: "Find the best card for every store",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthBar />
        <div
  style={{
    maxWidth: 520,
    margin: "0 auto",
    padding: "16px",
  }}
>

          {children}
        </div>
      </body>
    </html>
  );
}
