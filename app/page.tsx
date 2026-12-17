import Image from "next/image";
import Link from "next/link";

const cardShadow = "shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(0,35,75,0.14)]";
const arrowIcon = <svg className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;

const featuredSoftware = [
    { title: "StarStream IPTV App", icon: "play-btn-fill", tag: "Broadcasting", description: "Customizable IPTV app for mobile and TV with overlays and real-time analytics.", href: "/products" },
    { title: "StarStream IPTV Server", icon: "hdd-network-fill", tag: "Infrastructure", description: "Bootable ISO with encrypted license validation, vCLI shell, and link bonding.", href: "/products" },
    { title: "VisionDNS", icon: "shield-lock-fill", tag: "Security", description: "Turnkey secure DNS with DNSSEC, threat filtering, and NTC-compliant logging.", href: "/products" },
    { title: "RadiusT", icon: "cpu-fill", tag: "Provisioning", description: "Automated bandwidth provisioning, billing, QR payments, and auto-reconnection.", href: "/products" },
    { title: "AI Swarm", icon: "cpu-fill", tag: "Automation", description: "Jetson-powered AI nodes for autonomous support, monitoring, and diagnostics.", href: "/products" },
];

export default function Home() {
return (<main className="shrink-0">

<header className="w-full pb-8 pt-14 lg:pb-12 lg:pt-24" aria-labelledby="hero-heading">
    <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
    <div className="mx-auto flex w-full max-w-[820px] flex-col items-center text-center">
        <p data-motion="up" data-motion-hero data-stagger="0" className="inline-flex items-center rounded-full border border-black/10 bg-white/75 px-3.5 py-1 text-xs font-semibold text-[#333333]/80 backdrop-blur-sm">
            Visual Security System Information Technology Solutions
        </p>

        <h1 id="hero-heading" data-motion="up" data-motion-hero data-stagger="1" className="mt-5 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] xl:text-[44px] xl:leading-[58px] [text-wrap:balance]">
            Discover and publish trusted{" "}
            <br className="hidden sm:inline" />ISP &amp; security software
        </h1>

        <p data-motion="up" data-motion-hero data-stagger="2" className="mt-4 max-w-[580px] text-base font-medium leading-[26px] text-[#333333]/75">
            VisualSec brings together our engineering team and verified developers to distribute secure DNS, IPTV, and network automation software.
        </p>

        <div data-motion="up" data-motion-hero data-stagger="3" className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link className="group inline-flex h-12 items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] motion-reduce:transition-none" href="/products">
                Explore Products
                {arrowIcon}
            </Link>
            <Link className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white/80 px-6 text-base font-semibold leading-[26px] text-[#333333] transition-colors duration-200 hover:border-[#333333] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333] motion-reduce:transition-none" href="/products?action=submit">
                Publish Software
            </Link>
        </div>
    </div>
    </div>
</header>

<section id="features" className="scroll-mt-20 py-6 lg:py-8" aria-labelledby="platforms-heading">
    <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
        <div className="mb-6 text-center">
            <h2 id="platforms-heading" data-motion="up" className="text-xl font-semibold tracking-[-0.02em] text-[#333333] sm:text-2xl">
                Featured Software
            </h2>
        </div>
        <div className="platforms-marquee py-2">
        <div className="platforms-marquee-track">
            {[0, 1].map((copy) => (
                <div key={copy} aria-hidden={copy === 1 ? "true" : undefined} className="flex shrink-0 items-stretch gap-5 pr-5">
                    {featuredSoftware.map((platform) => (
                        <Link
                            key={`${copy}-${platform.title}`}
                            href={platform.href}
                            tabIndex={copy === 1 ? -1 : undefined}
                            className={`group flex w-[280px] shrink-0 flex-col rounded-2xl border border-[#e3eaf2] bg-white/90 p-5 text-left backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#0064e0]/35 motion-reduce:transform-none motion-reduce:transition-none sm:w-[300px] ${cardShadow}`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0064e0]/10" aria-hidden="true">
                                    <span className="block size-5 bg-[#0064e0]" style={{ maskImage: `url(/icons/${platform.icon}.svg)`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }} />
                                </span>
                                <span className="rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-0.5 text-[11px] font-semibold text-[#333333]/75">
                                    {platform.tag}
                                </span>
                            </div>
                            <h3 className="mt-4 text-base font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                                {platform.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-6 text-[#526477]">
                                {platform.description}
                            </p>
                        </Link>
                    ))}
                </div>
            ))}
        </div>
        </div>
    </div>
</section>

<section className="mt-6 w-full bg-[#EEF4FD] py-12 text-center md:py-16 lg:py-20" aria-labelledby="about-heading">
    <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
        <p data-motion="up" data-stagger="0" className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
            About VisualSec
        </p>
        <h2 id="about-heading" data-motion="up" data-stagger="1" className="mx-auto mt-2.5 max-w-[680px] text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#333333] md:text-[28px] md:leading-[36px] [text-wrap:balance]">
            Engineering the software behind reliable Philippine networks
        </h2>
        <p data-motion="up" data-stagger="2" className="mx-auto mt-3 max-w-[640px] text-sm leading-6 text-[#333333]/75 sm:text-base sm:leading-[26px]">
            Visual Security System Information Technology Solutions builds carrier-grade platforms and collaborates with developers to bring secure DNS, digital broadcasting, and network automation to ISPs and enterprises.
        </p>

        <div className="mt-12 grid gap-10 md:mt-14 md:grid-cols-3 md:gap-8 lg:mt-16 lg:gap-12">
            {[
                {
                    title: "Carrier-grade platforms built for Philippine ISPs",
                    icon: (
                        <>
                            <circle cx="32" cy="32" r="24" fill="#D8E8FC" />
                            <rect x="24" y="18" width="16" height="10" rx="2.5" fill="#FFFFFF" stroke="#00234b" strokeWidth="2" />
                            <path d="M32 28v8M20 40v-4h24v4" stroke="#0064e0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                            <rect x="14" y="40" width="12" height="8" rx="2" fill="#FFFFFF" stroke="#00234b" strokeWidth="2" />
                            <rect x="38" y="40" width="12" height="8" rx="2" fill="#FFFFFF" stroke="#00234b" strokeWidth="2" />
                        </>
                    ),
                },
                {
                    title: "Verified software from our team and developers",
                    icon: (
                        <>
                            <circle cx="32" cy="32" r="24" fill="#D8E8FC" />
                            <path d="M32 16 19 21v10c0 8.5 5.4 14.3 13 17 7.6-2.7 13-8.5 13-17V21L32 16Z" fill="#FFFFFF" stroke="#00234b" strokeWidth="2" strokeLinejoin="round" />
                            <path d="m26.5 32.5 3.8 3.8 7.5-7.8" stroke="#0064e0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </>
                    ),
                },
                {
                    title: "Secure DNS, IPTV, and automated operations",
                    icon: (
                        <>
                            <circle cx="32" cy="32" r="24" fill="#D8E8FC" />
                            <rect x="16" y="20" width="32" height="22" rx="3.5" fill="#FFFFFF" stroke="#00234b" strokeWidth="2" />
                            <path d="m29 26.5 8 4.5-8 4.5v-9Z" fill="#0064e0" />
                            <path d="M25 46h14M32 42v4" stroke="#00234b" strokeWidth="2" strokeLinecap="round" />
                        </>
                    ),
                },
            ].map((item, index) => (
                <div key={item.title} data-motion="up" data-stagger={String(index + 2)} className="flex flex-col items-center">
                    <div className="mb-5 flex size-24 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_-8px_rgba(0,35,75,0.14)]" aria-hidden="true">
                        <svg className="size-16" viewBox="0 0 64 64" fill="none">
                            {item.icon}
                        </svg>
                    </div>
                    <h3 className="max-w-[260px] text-base font-semibold leading-6 text-[#333333] md:text-lg md:leading-7">
                        {item.title}
                    </h3>
                </div>
            ))}
        </div>

        <div data-motion="up" data-stagger="5" className="mt-10 flex justify-center lg:mt-12">
            <Link className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] motion-reduce:transition-none sm:w-auto" href="/about-us">
                Learn More About Us
                {arrowIcon}
            </Link>
        </div>
    </div>
</section>

<section className="relative isolate w-full overflow-hidden bg-[#94C3FF] py-12 md:py-16 lg:py-20" aria-labelledby="services-heading">
    <span className="pointer-events-none absolute -bottom-32 -right-24 -z-10 h-[360px] w-[520px] rounded-full bg-[#B9D8FF]/75 blur-[2px] md:h-[420px] md:w-[680px]" aria-hidden="true" />
    <div className="mx-auto grid w-full max-w-[1568px] items-center gap-10 px-6 md:grid-cols-2 lg:gap-16 lg:px-16">
        <div className="text-center md:text-left">
            <p data-motion="up" data-stagger="0" className="text-xs font-semibold uppercase tracking-[0.14em] text-[#00234b]/75">
                Our Services
            </p>
            <h2 id="services-heading" data-motion="up" data-stagger="1" className="mt-2.5 text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#00234b] md:text-[28px] md:leading-[36px] lg:text-[32px] lg:leading-[42px] [text-wrap:balance]">
                End-to-end engineering for ISPs and growing enterprises
            </h2>
            <p data-motion="up" data-stagger="2" className="mx-auto mt-3.5 max-w-[460px] text-sm leading-6 text-[#00234b]/85 sm:text-base sm:leading-[26px] md:mx-0">
                From carrier-grade routing and digital IPTV headends to custom software platforms, our team helps you design, deploy, and scale with confidence.
            </p>
            <div data-motion="up" data-stagger="3" className="mt-7 flex justify-center md:justify-start">
                <Link className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[#00234b] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0b3466] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00234b] motion-reduce:transition-none sm:w-auto" href="/services">
                    Explore Services
                    {arrowIcon}
                </Link>
            </div>
        </div>

        <div className="flex flex-col gap-3.5">
            {[
                {
                    title: "Network Infrastructure",
                    summary: "GPON, DOCSIS, BGP routing, and DNS-layer security hardening.",
                    href: "/services#network-infrastructure",
                    icon: <><rect x="8" y="3" width="8" height="6" rx="1.5" /><path d="M12 9v5M5 17v-3h14v3" /><rect x="2" y="17" width="6" height="4" rx="1" /><rect x="16" y="17" width="6" height="4" rx="1" /></>,
                },
                {
                    title: "Digital Broadcasting",
                    summary: "Turnkey IPTV servers, multicast tuning, and branded streaming apps.",
                    href: "/services#digital-broadcasting",
                    icon: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="m10 8 5 3-5 3V8ZM8 21h8m-4-4v4" /></>,
                },
                {
                    title: "Software Development",
                    summary: "Custom portals, automated ISP billing, APIs, and edge AI tools.",
                    href: "/services#software-development",
                    icon: <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />,
                },
            ].map((service, index) => (
                <Link
                    key={service.title}
                    href={service.href}
                    data-motion="up"
                    data-stagger={String(index + 1)}
                    className="group flex items-start gap-4 rounded-2xl bg-white/95 p-4 text-left shadow-[0_8px_24px_-12px_rgba(0,35,75,0.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00234b] motion-reduce:transform-none motion-reduce:transition-none sm:p-5"
                >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FD] text-[#0064e0]" aria-hidden="true">
                        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            {service.icon}
                        </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-semibold leading-6 text-[#00234b] transition-colors group-hover:text-[#0064e0]">
                            {service.title}
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-[#526477]">
                            {service.summary}
                        </p>
                    </div>
                    <span className="mt-1 shrink-0 text-[#00234b]/60 transition-colors group-hover:text-[#0064e0]" aria-hidden="true">
                        {arrowIcon}
                    </span>
                </Link>
            ))}
        </div>
    </div>
</section>

<section className="w-full bg-white py-12 md:py-16 lg:py-20" aria-labelledby="blog-heading">
    <div className="mx-auto grid w-full max-w-[1568px] items-center gap-8 px-6 md:grid-cols-2 lg:gap-14 lg:px-16">
        <div data-motion="up" data-stagger="0" className="relative aspect-[16/10] w-full overflow-hidden bg-[#eef4fd]">
            <Image
                src="/images/blog/visualsec-blog-feature.jpg"
                alt="VisualSec network engineer working at a bright modern desk"
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
            />
        </div>

        <div className="text-left">
            <p data-motion="up" data-stagger="0" className="text-base font-semibold leading-5 text-[#333333] md:text-lg md:leading-6">
                VisualSec Blog
            </p>
            <h2 id="blog-heading" data-motion="up" data-stagger="1" className="mt-3 text-xl font-semibold leading-[26px] tracking-[-0.015em] text-[#333333] md:text-2xl md:leading-[32px] lg:mt-[18px] [text-wrap:balance]">
                Engineering guides and insights for modern ISPs
            </h2>
            <ul data-motion="up" data-stagger="2" className="mt-5 list-disc space-y-1.5 pl-[18px] text-base font-medium leading-[26px] text-[#333333]/85">
                <li>Deep dives into MikroTik DHCP, PPPoE, and bullet queue setups</li>
                <li>Practical playbooks on securing GPON IPTV VLANs and DNS traffic</li>
                <li>
                    Real-world stories on{" "}
                    <Link href="/blog/deploying-ai-swarm-in-remote-isps" className="underline decoration-[#333333]/60 underline-offset-2 transition-colors hover:text-[#0064e0] hover:decoration-[#0064e0]">
                        deploying AI Swarm in remote ISPs
                    </Link>
                    <span className="ml-2 inline-block rounded-[2px] bg-[#0064e0]/15 px-1.5 py-0.5 align-middle text-[11px] font-semibold leading-none text-[#0064e0]">
                        New
                    </span>
                </li>
            </ul>
            <div data-motion="up" data-stagger="3" className="mt-7 lg:mt-10">
                <Link className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] motion-reduce:transition-none sm:w-auto" href="/blog">
                    Visit the Blog
                    {arrowIcon}
                </Link>
            </div>
        </div>
    </div>
</section>

<section className="w-full bg-white pb-14 pt-2 md:pb-20" aria-labelledby="newsletter-heading">
    <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
    <div data-motion="up" className="bg-[#F7F9FC] px-6 py-10 sm:px-10 md:px-12 md:py-16 lg:px-16 lg:py-20">
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div className="text-left">
                <p className="text-base font-semibold leading-5 text-[#333333] md:text-lg md:leading-6">
                    The VisualSec newsletter
                </p>
                <h2 id="newsletter-heading" className="mt-2.5 text-xl font-semibold leading-[26px] tracking-[-0.015em] text-[#333333] md:mt-3 md:text-2xl md:leading-[32px]">
                    Stay informed. Stay connected.
                </h2>
                <p className="mt-3 max-w-[420px] text-sm leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                    News, insights, and updates from VisualSec, delivered to your inbox.
                </p>
                <div className="mt-6">
                    <Link
                        href="/sign-up"
                        prefetch={false}
                        className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] motion-reduce:transition-none sm:w-auto"
                    >
                        Sign up
                        {arrowIcon}
                    </Link>
                    <p className="mt-3 text-xs leading-5 text-[#526477]">
                        Your privacy matters. Read our{" "}
                        <Link href="/privacy-policy" className="text-[#333333] underline underline-offset-2 transition-colors hover:text-[#0064e0]">
                            privacy policy
                        </Link>
                        .
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3" aria-label="Newsletter coverage">
                {[
                    { name: "StarStream IPTV", sub: "Broadcasting", icon: "play-btn-fill" },
                    { name: "VisionDNS", sub: "Secure DNS", icon: "shield-lock-fill" },
                    { name: "RadiusT", sub: "Provisioning", icon: "cpu-fill" },
                    { name: "AI Swarm", sub: "Edge AI", icon: "cpu-fill" },
                    { name: "GPON & BGP", sub: "Infrastructure", icon: "diagram-3-fill" },
                    { name: "Release Notes", sub: "Product Updates", icon: "hdd-network-fill" },
                ].map((topic) => (
                    <div key={topic.name} className="flex items-center gap-3 text-left">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#00234b]/[0.07]" aria-hidden="true">
                            <span
                                className="block size-4 bg-[#333333]"
                                style={{
                                    maskImage: `url(/icons/${topic.icon}.svg)`,
                                    maskSize: "contain",
                                    maskRepeat: "no-repeat",
                                    maskPosition: "center",
                                }}
                            />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold leading-5 tracking-tight text-[#333333]">
                                {topic.name}
                            </p>
                            <p className="truncate text-[11px] font-medium leading-4 text-[#526477]">
                                {topic.sub}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
    </div>
</section>
        </main>);
}
