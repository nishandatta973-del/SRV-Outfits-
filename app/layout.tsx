
import "./globals.css";

export const metadata = {
  title: "SRV. OUTFITS",
  description: "Discover your style with SRV. OUTFITS.",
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
