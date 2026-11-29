import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FightCore — A essência da luta. A gestão da sua academia.",
  description: "Plataforma SaaS Multi-Tenant para Gestão de Academias e Tatames de Artes Marciais.",
  icons: {
    icon: "/fightcore-icon.svg",
    shortcut: "/fightcore-icon.svg",
    apple: "/fightcore-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FightCore",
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
        <link rel="icon" href="/fightcore-icon.svg" type="image/svg+xml" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#1C1C1C" />
      </head>
      <body className="min-h-full flex flex-col bg-[#1C1C1C] text-[#F5F5F5] font-sans selection:bg-[#FFC107] selection:text-[#191919]">
        {children}
      </body>
    </html>
  );
}
