import "./globals.css";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://srv-outfits.netlify.app"),
  title: {
    default: "SRV. OUTFITS | Style, Comfort & Confidence",
    template: "%s | SRV. OUTFITS",
  },
  description: "Explore the SRV. OUTFITS collection. Discover stylish men's and women's outfits and submit Cash on Delivery order requests.",
  applicationName: "SRV. OUTFITS",
  keywords: ["SRV OUTFITS", "fashion", "men's outfits", "women's outfits", "clothing Bangladesh"],
  openGraph: {
    title: "SRV. OUTFITS | Style, Comfort & Confidence",
    description: "Discover outfits made to bring confidence to every day. Cash on Delivery order requests available.",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://srv-outfits.netlify.app",
    siteName: "SRV. OUTFITS",
    type: "website",
    images: ["https://raw.githubusercontent.com/nishandatta973-del/SRV-Outfits-/main/srv-outfits-logo.webp"],
  },
  twitter: {
    card: "summary",
    title: "SRV. OUTFITS",
    description: "Style • Comfort • Confidence",
    images: ["https://raw.githubusercontent.com/nishandatta973-del/SRV-Outfits-/main/srv-outfits-logo.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
