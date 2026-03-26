import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CampusSide — University Gig & Marketplace",
  description:
    "The trusted platform for university students to post gigs and buy/sell campus items.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    profile = await prisma.user
      .findUnique({
        where: { id: user.id },
        select: { fullName: true, avatarUrl: true },
      })
      .catch(() => null);
  }

  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50">
        <Providers>
          <Navbar user={user} profile={profile} />
          <main className="flex-1">{children}</main>
          <footer className="border-t bg-white py-6 mt-auto">
            <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-500">
              <div className="flex justify-center gap-6">
                <a href="#" className="hover:text-gray-700">About</a>
                <a href="#" className="hover:text-gray-700">Terms</a>
                <a href="#" className="hover:text-gray-700">Privacy</a>
                <a href="#" className="hover:text-gray-700">Contact</a>
              </div>
              <p className="mt-2">
                © {new Date().getFullYear()} CampusSide. For university students only.
              </p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
