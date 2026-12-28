import type { Metadata, Viewport } from "next";
import { Archivo, Geist } from "next/font/google";
import "./globals.css";
import { VeilleBrouillons } from "./cave/[slug]/reservations/brouillons";
import { ValidationDouce } from "@/composants/validation-douce";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Refonte du back-office (4.12.2026) : Geist remplace Inter pour le texte (skill high-end-visual-design, police libre).
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EnCave",
  description: "Le gestionnaire de réservations des caves valaisannes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Le fond de l'application (`--canvas`) : le navigateur ne lit pas nos tokens.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f1" },
    { media: "(prefers-color-scheme: dark)", color: "#14100e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${archivo.variable} ${geist.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <ValidationDouce />
        <VeilleBrouillons />
      </body>
    </html>
  );
}
