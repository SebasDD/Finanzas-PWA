import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { BottomNav } from "@/components/BottomNav";
import { AddFab } from "@/components/AddFab";
import { PwaRegister } from "@/components/PwaRegister";
import { MotionProvider } from "@/components/MotionProvider";

export const metadata: Metadata = {
  title: "Finanzas",
  description: "Gestión de finanzas personales",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Finanzas", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: { apple: "/icons/180", icon: "/icons/192" },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0C" },
    { media: "(prefers-color-scheme: light)", color: "#F6F7F9" },
  ],
};

const themeScript = `try{var t=localStorage.getItem('theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <MotionProvider>
          <StoreProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
            >
              Ir al contenido principal
            </a>
            <main
              id="main-content"
              className="mx-auto min-h-dvh w-full max-w-[460px] px-4"
              style={{
                paddingTop: "max(env(safe-area-inset-top), 16px)",
                paddingBottom: "calc(148px + env(safe-area-inset-bottom))",
              }}
            >
              {children}
            </main>
            <AddFab />
            <BottomNav />
          </StoreProvider>
        </MotionProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
