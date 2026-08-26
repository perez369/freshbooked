import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { getPlatformSession } from "@/lib/platform-auth";
import { getRequestPathname, isAdminPath } from "@/lib/request-path";
import { resolveRequestContext } from "@/lib/request-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FreshBooked",
  description: "Online booking for barber shops and salons.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await resolveRequestContext();
  const pathname = await getRequestPathname();
  const adminRoute = isAdminPath(pathname);
  const tenantStorefront = context.kind === "tenant" && !adminRoute;
  const platformSession =
    context.kind === "platform" ? await getPlatformSession() : null;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {adminRoute || tenantStorefront ? (
          children
        ) : (
          <AppShell
            context={context}
            platformSession={platformSession}
            pathname={pathname}
          >
            {children}
          </AppShell>
        )}
      </body>
    </html>
  );
}
