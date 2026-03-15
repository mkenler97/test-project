import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deal Command Center",
  description: "AE Deal Command Center powered by HubSpot, Gmail, Slack & Claude",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
