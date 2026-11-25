import Image from "next/image";
import Link from "./top-navigation-link";

export function FooterNavigation() {
  return (
        <footer className="relative isolate mt-auto overflow-hidden bg-[#00234b] px-5 font-sans text-white sm:px-8">
            <div className="mx-auto max-w-[1200px]">
                <div className="flex flex-col items-center gap-4 pt-8 pb-5 sm:gap-5 sm:pt-9 sm:pb-6">
                    <Link href="/" aria-label="VSSIT Solutions home" className="group inline-flex size-12 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                        <Image src="/vssit-solutions-logo.svg" alt="" width={44} height={44} className="size-11 object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none" />
                    </Link>
                    <nav aria-label="Footer">
                        <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0 sm:gap-x-4">
                            {[
                                { label: "About", href: "/about" },
                                { label: "Contact", href: "/contact" },
                                { label: "FAQ", href: "/faq" },
                                { label: "Privacy policy", href: "https://visualsec.solutions/privacy.html" },
                                { label: "Terms & conditions", href: "https://visualsec.solutions/terms.html" },
                            ].map(link => <li key={link.label}><Link href={link.href} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-white transition-colors duration-200 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none">{link.label}</Link></li>)}
                        </ul>
                    </nav>
                </div>
                <div className="h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]" aria-hidden="true" />
                <div className="py-5 text-center">
                    <p className="text-xs leading-6 text-white/65">&copy; 2026 VSSIT Solutions | All Rights Reserved</p>
                </div>
            </div>
        </footer>
  );
}

