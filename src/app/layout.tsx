import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://tatamer.com.br"),
  title: "TATAMER — Sua academia. Sua gestão. Sua evolução.",
  description: "Plataforma SaaS Multi-Tenant para Gestão de Academias e Tatames de Artes Marciais.",
  icons: {
    icon: "/tatamer-icon.svg",
    shortcut: "/tatamer-icon.svg",
    apple: "/tatamer-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TATAMER",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="h-full antialiased dark">
      <head>
        <link rel="icon" href="/tatamer-icon.svg" type="image/svg+xml" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#18191C" />
      </head>
      <body className="min-h-full flex flex-col bg-[#18191C] text-[#F4F4F1] font-sans selection:bg-[#D9232E] selection:text-[#F4F4F1]">
        {children}
      </body>
    </html>
  );
}
