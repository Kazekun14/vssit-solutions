import type { Metadata } from "next";
import { PublicNavigation } from "./public-navigation";
import { PageMotion } from "./page-motion";
import { HeaderNavigation } from "./header-navigation";
import { FooterNavigation } from "./footer-navigation";
import { NavigationScrollReset } from "./top-navigation-link";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./site.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VisualSec | Home",
    template: "VisualSec | %s",
  },
  description:
    "VisualSec delivers IPTV platforms, network automation, AI-powered tools, secure DNS, and expert consultancy for ISPs in the Philippines.",
  icons: {
    icon: "/vssit-solutions-logo.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="ambient-background" aria-hidden="true" />
        <div className="site-content">
          <div className="flex min-h-screen flex-col font-sans leading-normal text-[#212529]">
            <PublicNavigation><HeaderNavigation /></PublicNavigation>
            <NavigationScrollReset />
            <PageMotion>{children}</PageMotion>
            <PublicNavigation><FooterNavigation /></PublicNavigation>
          </div>
        </div>
      </body>
    </html>
  );
}
