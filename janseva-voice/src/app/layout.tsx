import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JanSeva Voice — बोलके फॉर्म भरो",
  description:
    "Everyday voice-first civic access for India. Speak in Hindi, Hinglish, or English to file municipal & public service requests without typing or filling forms.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#D95D24",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF8F4] text-[#141B29] antialiased selection:bg-[#D95D24]/20">
        {children}
      </body>
    </html>
  );
}
