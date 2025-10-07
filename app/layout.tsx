import type { Metadata } from "next";
import "./globals.css";
import { ChatProvider } from "@/providers/ChatProvider";
import { SlideProvider } from "@/providers/SlideProvider";

export const metadata: Metadata = {
  title: "LintSlides - AI Presentation Generator",
  description: "Create professional presentations with AI-powered slide generation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ChatProvider>
          <SlideProvider>
            {children}
          </SlideProvider>
        </ChatProvider>
      </body>
    </html>
  );
}
