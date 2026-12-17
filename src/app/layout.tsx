import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono, DotGothic16 } from "next/font/google";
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
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dotGothic = DotGothic16({
  variable: "--font-dot-gothic",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "ETERNALS STUDIO — Visual Identity, Motion & Web Engineering",
    template: "%s | ETERNALS STUDIO",
  },
  description:
    "Bespoke brand systems, motion graphics, 3D assets, and custom web applications crafted for esports organizations, creators, and modern companies.",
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
          className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${dotGothic.variable} font-sans antialiased min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-black text-slate-900 dark:text-white selection:bg-[#00FFDF] selection:text-black`}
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
