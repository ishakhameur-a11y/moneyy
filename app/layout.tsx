import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { DEFAULT_LANGUAGE, DIRECTION, LANGUAGE_STORAGE_KEY } from "@/lib/i18n/config";
import { I18nProvider } from "@/lib/i18n/provider";
import { StoreProvider } from "@/lib/store";
import { CANVAS_COLOR } from "@/lib/theme";
import ar from "@/messages/ar.json";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

// The document is rendered in the default language; the provider flips lang/dir on the client.
export const metadata: Metadata = {
  title: ar.app.name,
  description: ar.app.description,
  applicationName: ar.app.name,
  appleWebApp: {
    capable: true,
    title: ar.app.shortName,
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: CANVAS_COLOR,
  colorScheme: "dark",
};

// Runs before the first paint: puts the saved language and direction on <html> so the page
// doesn't start in the wrong direction. The attributes are the only thing it touches
// (hence suppressHydrationWarning on <html>); the text itself follows once React has mounted.
const LANGUAGE_SCRIPT = `try{var l=localStorage.getItem(${JSON.stringify(LANGUAGE_STORAGE_KEY)});if(l==="ar"||l==="en"){var d=document.documentElement;d.lang=l;d.dir=l==="ar"?"rtl":"ltr"}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang={DEFAULT_LANGUAGE}
      dir={DIRECTION[DEFAULT_LANGUAGE]}
      className={plex.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <I18nProvider>
          <StoreProvider>{children}</StoreProvider>
          <BottomNav />
        </I18nProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
