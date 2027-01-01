import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { BottomNav } from "@/components/BottomNav";
import { AddFab } from "@/components/AddFab";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "Finanzas",
  description: "Finanzas personales",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Finanzas", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: { apple: "/icons/180", icon: "/icons/192" },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#090A0E" }, { media: "(prefers-color-scheme: light)", color: "#F4F5F7" }],
};

const themeScript = `try{var t=localStorage.getItem('theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StoreProvider>
          <main
            className="mx-auto min-h-dvh max-w-xl px-4"
            style={{ paddingTop: "max(env(safe-area-inset-top), 14px)", paddingBottom: "calc(150px + env(safe-area-inset-bottom))" }}
          >
            {children}
          </main>
          <AddFab />
          <BottomNav />
        </StoreProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
