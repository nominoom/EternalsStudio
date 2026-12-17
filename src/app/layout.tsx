import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { CartProvider } from "../context/CartContext";
import { AdminProvider } from "../context/AdminContext";
import { SiteContentProvider } from "../context/SiteContentContext";
import CartDrawer from "../components/CartDrawer";
import AdminSidebar from "../components/AdminSidebar";
import BubbleBackground from "../components/BubbleBackground";
import TawkWidget from "../components/TawkWidget";
import LiveEditorBar from "../components/LiveEditorBar";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Eternals Studio — Brand Identity, Motion, 3D & Web",
    template: "%s — Eternals Studio",
  },
  description:
    "Multidisciplinary creative studio designing brand identities, motion graphics, 3D visuals, and web applications for teams, creators, and modern companies.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/eternals-logo.jpg", type: "image/jpeg" },
    ],
    shortcut: "/favicon.ico",
    apple: "/eternals-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark" suppressHydrationWarning>
        <body
          className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} font-sans antialiased min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7] selection:bg-[#00E5C3] selection:text-[#08090A] overflow-x-hidden`}
        >
          <SiteContentProvider>
            <AdminProvider>
              <CartProvider>
                <BubbleBackground />
                <LiveEditorBar />
                {children}
                <CartDrawer />
                <AdminSidebar />
                <TawkWidget />
              </CartProvider>
            </AdminProvider>
          </SiteContentProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
