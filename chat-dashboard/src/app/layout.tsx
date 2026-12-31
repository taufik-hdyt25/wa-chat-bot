import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TH Bot | WhatsApp AI",
  description: "TH Bot autonomous WhatsApp AI dashboard",
  icons: {
    icon: { url: '/favicon.ico?v=th-bot-green-1', sizes: 'any' },
    apple: { url: '/logo.png?v=th-bot-green-1', sizes: '256x256', type: 'image/png' },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} font-sans h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster theme="light" position="top-right" />
      </body>
    </html>
  );
}
