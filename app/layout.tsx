import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import Header from "@/components/header";
import { Toaster } from "@/components/ui/sonner";
import ScrollToTopButton from "@/components/scrollOnTop";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ndulinka.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NdụLinka - AI Lab Test Analyzer & Telehealth Platform",
    template: "%s | NdụLinka",
  },
  description:
    "Snap or upload your lab test results for plain-English explanations and health tips, export printable PDF health histories, and consult verified doctors.",
  keywords: [
    "lab test analyzer",
    "AI lab result interpreter",
    "telehealth",
    "online doctor consultation",
    "patient health history PDF",
    "drug verification",
    "NdụLinka",
  ],
  icons: {
    icon: [
      { url: "/logo-icon.svg", type: "image/svg+xml" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "NdụLinka - AI Lab Test Analyzer & Telehealth",
    description:
      "Understand your lab test results instantly with AI, keep printable PDF health histories, and connect with verified medical specialists.",
    url: siteUrl,
    siteName: "NdụLinka",
    type: "website",
    images: [{ url: "/web-app-manifest-512x512.png", width: 512, height: 512, alt: "NdụLinka" }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} bg-background text-foreground antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <Header />
          <main className="min-h-screen">{children}</main>
          <Toaster richColors position={"top-center"} />
          <ScrollToTopButton />
          <footer className="bg-muted/40 border-t border-emerald-950/40 py-8 text-center text-xs text-muted-foreground">
            <div className="container mx-auto px-4">
              <p>© {new Date().getFullYear()} NdụLinka Healthcare Platform. All medical data is strictly confidential.</p>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
