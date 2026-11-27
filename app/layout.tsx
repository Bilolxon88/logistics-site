import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Logistics & Mobility · Dispetcher paneli",
  description: "Hududlararo yuklar, transport va reyslar boshqaruvi.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <head>
        <link rel="stylesheet" href="/dashboard.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
