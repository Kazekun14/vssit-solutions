import type { Metadata } from "next";
import { PageMotion } from "./page-motion";
import { HeaderNavigation } from "./header-navigation";
import { FooterNavigation } from "./footer-navigation";
import { NavigationScrollReset } from "./top-navigation-link";
import { Bebas_Neue, Montserrat } from "next/font/google";
import "./globals.css";
import "./site.css";

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VSSIT SOLUTIONS | Home",
    template: "VSSIT SOLUTIONS | %s",
  },
  description:
    "VSSIT SOLUTIONS delivers IPTV platforms, network automation, AI-powered tools, secure DNS, and expert consultancy for ISPs in the Philippines.",
  icons: {
    icon: "/vssit-solutions-logo.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${bebasNeue.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="network-background" aria-hidden="true">
          <svg className="network-background-lines" viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMid slice" fill="none">
            {["translate(0 0)", "translate(1440 0) scale(-1 1)"].map(transform => (
              <g key={transform} transform={transform}>
                <g className="network-traces">
                  <path d="M0 180H120L220 280V540L100 660H0M0 420H80L160 500V780L300 920V1000" />
                  <path d="M0 820H160L260 720V400L340 320V0" />
                </g>
                <g className="network-signals">
                  <path pathLength="100" d="M0 180H120L220 280V540L100 660H0" />
                  <path pathLength="100" d="M0 820H160L260 720V400L340 320V0" />
                </g>
                <g className="network-nodes">
                  <circle cx="220" cy="280" r="4" /><circle cx="160" cy="780" r="4" />
                  <circle cx="260" cy="400" r="4" />
                </g>
                <g className="network-node-halos">
                  <circle cx="220" cy="280" r="12" />
                  <circle cx="160" cy="780" r="12" />
                  <circle cx="260" cy="400" r="12" />
                </g>
              </g>
            ))}
          </svg>
        </div>
        <div className="site-content">
          <div className="flex min-h-screen flex-col pt-16 font-sans leading-normal text-[#212529]">
            <HeaderNavigation />
            <NavigationScrollReset />
            <PageMotion>{children}</PageMotion>
            <FooterNavigation />
          </div>
        </div>
      </body>
    </html>
  );
}
