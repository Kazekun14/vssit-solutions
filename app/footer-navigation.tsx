import Link from "./top-navigation-link";

const companyLinks = [
  { label: "Home", href: "/" },
  { label: "About us", href: "/about-us" },
  { label: "Products", href: "/products" },
  { label: "Services", href: "/services" },
  { label: "Contact us", href: "/contact-us" },
  { label: "FAQs", href: "/faqs" },
];

const discoverLinks = [
  { label: "StarStream IPTV: Digital broadcasting", href: "/products" },
  { label: "VisionDNS: Secure DNS & NTC logging", href: "/products" },
  { label: "RadiusT: ISP billing & provisioning", href: "/products" },
  { label: "AI Swarm: Edge AI for network ops", href: "/products" },
  { label: "Engineering Blog", href: "/blog", isNew: true },
];

const developerLinks = [
  { label: "Become a Publisher", href: "/products?action=submit" },
];

const partnerLinks = [
  { label: "Network infrastructure consultancy", href: "/services#network-infrastructure" },
  { label: "Digital broadcasting systems", href: "/services#digital-broadcasting" },
  { label: "Custom software development", href: "/services#software-development" },
  { label: "My Account", href: "/account" },
];

const linkClass =
  "inline-flex items-center pb-2 text-sm font-semibold leading-[22px] text-white/60 transition-colors duration-150 hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function FooterNavigation() {
  return (
    <footer className="relative isolate mt-auto bg-[#333333] font-sans text-white">
      <div className="mx-auto w-full max-w-[1568px] px-6 pt-8 pb-6 lg:px-16 lg:pt-10 lg:pb-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:flex lg:flex-row lg:justify-between lg:gap-8">
          <nav aria-label="VisualSec links">
            <h2 className="py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white">
              VisualSec
            </h2>
            <ul className="flex flex-col">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Discover platforms">
            <h2 className="py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white">
              Discover
            </h2>
            <ul className="flex flex-col">
              {discoverLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    <span>{link.label}</span>
                    {link.isNew ? (
                      <span className="ml-2 inline-flex h-5 items-center rounded-[2px] bg-[#0064e0] px-1.5 text-[11px] font-semibold leading-none tracking-[0.01em] text-white">
                        New
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <Link
              href="/products"
              className="inline-block py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white underline decoration-1 underline-offset-4 transition-colors hover:text-white/80 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Software Catalog
            </Link>
          </div>

          <div>
            <Link
              href="/services"
              className="inline-block py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white underline decoration-1 underline-offset-4 transition-colors hover:text-white/80 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Core Services
            </Link>
          </div>

          <nav aria-label="For developers">
            <h2 className="py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white">
              For Developers
            </h2>
            <ul className="flex flex-col">
              {developerLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="For ISPs and enterprises">
            <h2 className="py-2 text-base font-semibold leading-[26px] tracking-[0.01em] text-white">
              Are you an ISP or enterprise?
            </h2>
            <ul className="flex flex-col">
              {partnerLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-8 text-xs leading-4 text-white/75 lg:mt-12">
          Visual Security System Information Technology Solutions (VisualSec) provides ISP-grade software, secure DNS, digital broadcasting, and network consultancy. Third-party software published on the platform is reviewed and distributed under VisualSec&apos;s licensing and security standards.
        </p>
      </div>

      <div className="bg-[#000000]">
        <div className="mx-auto flex w-full max-w-[1568px] flex-col gap-3 px-6 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:px-16">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold leading-[22px]">
            <span className="text-white">&copy; 2026 VisualSec</span>
            <Link
              href="/terms-and-conditions"
              className="text-white/60 transition-colors hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Terms &amp; conditions
            </Link>
            <Link
              href="/privacy-policy"
              className="text-white/60 transition-colors hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Privacy policy
            </Link>
            <Link
              href="/faqs"
              className="text-white/60 transition-colors hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              FAQs
            </Link>
            <Link
              href="/contact-us"
              className="text-white/60 transition-colors hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Contact us
            </Link>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-white/60">
            <a
              href="tel:+639561886605"
              className="transition-colors hover:text-white focus-visible:rounded focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              +63 956-188-6605
            </a>
            <span aria-hidden="true" className="text-white/30">
              &middot;
            </span>
            <span>Philippines</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

