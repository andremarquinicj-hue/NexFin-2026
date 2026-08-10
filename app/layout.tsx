import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "NexFin Casal",
  description: "Controle financeiro completo para o casal",
  manifest: "/manifest.webmanifest"
};
export const viewport: Viewport = { themeColor: "#07111f", width: "device-width", initialScale: 1 };

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
