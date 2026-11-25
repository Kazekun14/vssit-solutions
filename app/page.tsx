/* Native image sizing preserves the source artwork. */
/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";

const cardShadow = "shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(0,35,75,0.14)]";
const cardHoverShadow = "hover:shadow-[0_1px_2px_rgba(16,24,40,0.04),0_28px_56px_-24px_rgba(0,35,75,0.28)]";
const arrowIcon = <svg className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;

export default function Home() {
return (<main className="shrink-0 pb-10">

<header className="w-full" aria-labelledby="hero-heading">
    <div className="relative isolate w-full overflow-hidden bg-[#03152c]">
        <div className="relative">
        <Image src="/images/technology-operations-hero.png" alt="" fill preload sizes="100vw" data-motion="hero-media" className="object-cover object-[65%_65%] lg:object-[right_65%]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,15,33,0.95)_0%,rgba(3,15,33,0.8)_60%,rgba(3,15,33,0.4)_100%)] lg:bg-[linear-gradient(90deg,rgba(3,15,33,0.9)_0%,rgba(3,15,33,0.65)_38%,rgba(3,15,33,0.12)_68%,transparent_100%)]" aria-hidden="true" />
        <div className="relative flex items-center px-[120px] max-[1024px]:px-3 py-12 sm:min-h-[440px] lg:min-h-[460px]">
            <div className="w-full max-w-[620px] lg:w-[56%]">
                <h1 id="hero-heading" data-motion="up" data-motion-hero data-stagger="0" className="text-[clamp(1.875rem,3.3vw,3rem)] font-semibold leading-[1.14] tracking-[-0.03em] text-white [text-wrap:balance]">Visual Security System <span className="mt-2 block text-white">Information Technology Solutions</span></h1>
                <p data-motion="up" data-motion-hero data-stagger="1" className="mt-6 max-w-[480px] text-sm leading-7 text-slate-200 sm:text-base">Secure. Intelligent. ISP-grade platforms built for the future of digital broadcasting and network automation.</p>
                <div data-motion="up" data-motion-hero data-stagger="2" className="mt-7 flex flex-wrap items-center gap-4">
                    <Link className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-lg border border-white bg-white px-6 py-3 text-sm font-semibold text-[#00234b] transition-colors duration-200 hover:border-slate-200 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none" href="/products">Explore Products<svg className="size-4 transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></Link>
                    <Link className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/50 bg-[#03152c]/30 px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none" href="/contact">Contact Us</Link>
                </div>
            </div>
        </div>
        </div>
        <div className="relative border-t border-white/10 bg-[#061b33] px-[120px] max-[1024px]:px-3">
            <ul className="grid divide-y divide-white/10 py-2 md:grid-cols-3 md:divide-x md:divide-y-0 md:py-7" aria-label="Our specialties">
                {[
                    { title: "Network infrastructure", detail: "ISP-grade systems and automation", icon: <><rect x="8" y="3" width="8" height="6" rx="1.5" /><path d="M12 9v5M5 17v-3h14v3" /><rect x="2" y="17" width="6" height="4" rx="1" /><rect x="16" y="17" width="6" height="4" rx="1" /></> },
                    { title: "Digital broadcasting", detail: "Connected platforms for modern media", icon: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="m10 8 5 3-5 3V8ZM8 21h8m-4-4v4" /></> },
                    { title: "Software development", detail: "Custom applications for your business", icon: <><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" /></> },
                ].map((specialty, index) => <li key={specialty.title} data-motion="up" data-motion-hero data-stagger={String(index + 3)} className="flex items-center gap-4 py-5 md:items-start md:px-5 md:py-0 first:md:pl-0 last:md:pr-0 xl:gap-5 xl:px-8">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white" aria-hidden="true">
                        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{specialty.icon}</svg>
                    </span>
                    <div className="min-w-0"><h2 className="text-sm font-semibold leading-6 text-white">{specialty.title}</h2><p className="mt-1 max-w-[240px] text-xs leading-5 text-slate-300">{specialty.detail}</p></div>
                </li>)}
            </ul>
        </div>
    </div>
</header>

<section className="px-5 pb-8 pt-12 sm:px-8 sm:pt-14 lg:pb-10 lg:pt-16" aria-labelledby="platform-heading">
    <div className="mx-auto max-w-[920px] text-center">
        <h2 id="platform-heading" data-motion="up" data-stagger="0" className="text-[clamp(2rem,4vw,3.5rem)] font-semibold leading-[1.12] tracking-[-0.04em] text-[#00234b] [text-wrap:balance]">Powering the Future of <span className="bg-[linear-gradient(110deg,#00234b_0%,#1d5592_50%,#3b8fd9_100%)] bg-clip-text text-transparent">ISP Technology and Network Intelligence</span></h2>
        <p data-motion="up" data-stagger="1" className="mx-auto mt-7 max-w-[700px] text-base leading-8 text-[#4a5d72] sm:text-lg sm:leading-8">Build scalable, secure, and responsive platforms with the modern framework from VSSIT Solutions&mdash;designed to accelerate digital broadcasting, network automation, and next-gen ISP solutions.</p>
        <div data-motion="up" data-stagger="2" className="mt-8 flex flex-col justify-center gap-3 min-[400px]:flex-row sm:gap-4">
            <a className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-[linear-gradient(180deg,#0b3a6e,#00234b)] px-7 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,35,75,0.6),inset_0_1px_0_rgba(255,255,255,0.14)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(0,35,75,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00234b] motion-reduce:transform-none motion-reduce:transition-none" href="#features">Get Started{arrowIcon}</a>
            <a className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#d3deea] bg-white/70 px-7 py-3 text-sm font-semibold text-[#00234b] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#00234b]/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00234b] motion-reduce:transform-none motion-reduce:transition-none" href="/about">Learn More</a>
        </div>
    </div>
</section>

<section className="scroll-mt-20 px-5 py-8 sm:px-8 lg:py-10" id="features" aria-labelledby="features-heading">
    <div className="mx-auto max-w-[1200px]">
        <div data-motion="up" className="mx-auto mb-8 max-w-[650px] text-center">
            <h2 id="features-heading" className="text-[clamp(1.75rem,2.8vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em] text-[#00234b] [text-wrap:balance]">Powering the Future of ISPs in the Philippines</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {[
                { title: "StarStream IPTV App", icon: "play-btn-fill", description: "A customizable IPTV app for both mobile and TV platforms. Includes channel overlays, user profiles, and real-time analytics." },
                { title: "StarStream IPTV Server", icon: "hdd-network-fill", description: "A secure bootable ISO with encrypted license validation, vCLI shell, and bonding support for modern digital broadcast systems." },
                { title: "AI Swarm", icon: "cpu-fill", description: "Jetson-powered AI swarm nodes for customer support, network monitoring, and real-time configuration assistance." },
                { title: "Network Consultancy", icon: "diagram-3-fill", description: "Expert consulting for GPON, DOCSIS, BGP, routing design, and server optimization tailored for Philippine ISPs." },
                { title: "RadiusT Network Provisioning", icon: "cpu-fill", description: "End-to-end solution for provisioning bandwidth, billing, QR code payments, auto-disconnection, and reconnection logic." },
                { title: "VisionDNS – Secure DNS", icon: "shield-lock-fill", description: "A turnkey, secure DNS solution with advanced filtering, threat intelligence, DNSSEC, and NTC-compliant logging. Designed for ISPs, LGUs, and enterprises." },
            ].map((service, index) => (
                <article key={service.title} data-motion="card" data-stagger={String(index % 3)} className={`group relative isolate overflow-hidden rounded-2xl border border-[#e3eaf2] bg-white/80 p-7 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[#cfdcea] motion-reduce:transform-none motion-reduce:transition-none sm:p-8 ${cardShadow} ${cardHoverShadow}`}>
                    <span className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[linear-gradient(90deg,#00234b,#3b8fd9)] transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none" aria-hidden="true" />
                    <span className="pointer-events-none absolute -right-20 -top-20 -z-10 size-48 rounded-full bg-[radial-gradient(circle,rgba(59,143,217,0.16),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none" aria-hidden="true" />
                    <span className="mb-7 flex size-12 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#0b3a6e,#00234b)] shadow-[0_10px_20px_-8px_rgba(0,35,75,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]" aria-hidden="true"><span className="block size-[22px] bg-white" style={{ maskImage: `url(/icons/${service.icon}.svg)`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }} /></span>
                    <h3 className="text-lg font-semibold leading-7 tracking-[-0.02em] text-[#00234b]">{service.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-[#526477]">{service.description}</p>
                </article>
            ))}
        </div>
    </div>
</section>

<section className="px-5 py-8 sm:px-8 lg:py-10" aria-labelledby="news-heading">
    <div className="mx-auto max-w-[1200px]">
        <div className="mx-auto mb-8 max-w-[700px] text-center">
            <h2 id="news-heading" data-motion="up" data-stagger="0" className="text-[clamp(1.75rem,2.8vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em] text-[#00234b]">From Our News Desk</h2>
            <p data-motion="up" data-stagger="1" className="mt-4 text-base leading-7 text-[#526477]">Stay updated with the latest milestones, client success stories, and breakthroughs from VSSIT Solutions. Discover how we&apos;re reshaping ISP infrastructure across the Philippines.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
            {[
                { id: 1, image: "mikrotik-configuration-1.png", alt: "MikroTik DHCP + PPPoE", category: "Networking", title: "MikroTik DHCP + PPPoE Bullet Config", description: "A deep dive into MikroTik’s DHCP and PPPoE setup using bullet queue configurations for ISP-grade control.", date: "June 12, 2025", isoDate: "2025-06-12", duration: "6 min read" },
                { id: 2, image: "gpon-security.png", alt: "Securing GPON", category: "Security", title: "Securing Your GPON Network", description: "We explore real attacks on GPON IPTV VLANs and how to isolate multicast floods with VLAN and IGMP Snooping rules.", date: "June 10, 2025", isoDate: "2025-06-10", duration: "8 min read" },
                { id: 3, image: "ai-swarm-deployment.png", alt: "AI Swarm Deployment", category: "AI", title: "Deploying AI Swarm in Remote ISPs", description: "How Jetson-powered AI nodes can handle customer support, ticketing, and diagnostics autonomously for rural ISPs.", date: "June 8, 2025", isoDate: "2025-06-08", duration: "5 min read" },
            ].map((post, index) => (
                <article key={post.id} data-motion="card" data-stagger={String(index)} className={`group relative flex min-w-0 flex-col rounded-2xl border border-[#e3eaf2] bg-white/85 p-2 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[#cfdcea] motion-reduce:transform-none motion-reduce:transition-none ${cardShadow} ${cardHoverShadow}`}>
                    <div className="relative overflow-hidden rounded-xl">
                        <img className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none" src={`/images/blog/${post.image}`} alt={post.alt} loading="lazy" />
                        <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(3,21,44,0.3))]" aria-hidden="true" />
                        <span className="absolute left-3 top-3 rounded-full border border-white/50 bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#00234b] shadow-sm backdrop-blur">{post.category}</span>
                    </div>
                    <div className="flex flex-1 flex-col px-4 pb-4 pt-6 sm:px-5">
                        <h3 className="text-lg font-semibold leading-7 tracking-[-0.02em] text-[#00234b]"><a className="transition-colors duration-200 after:absolute after:inset-0 after:rounded-2xl group-hover:text-[#1d5592] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[#0d6efd]" href={`https://visualsec.solutions/blog-post.html?id=${post.id}`}>{post.title}</a></h3>
                        <p className="mt-3 text-sm leading-7 text-[#526477]">{post.description}</p>
                        <div className="mt-auto pt-6">
                            <div className="flex items-center gap-3 border-t border-[#edf1f6] pt-5">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(145deg,#0b3a6e,#00234b)] text-[11px] font-semibold text-white ring-2 ring-white" aria-hidden="true">TC</span>
                                <div className="min-w-0"><p className="text-xs font-semibold text-[#00234b]">Tishri Clarin</p><p className="mt-1 text-[11px] leading-5 text-[#526477]"><time dateTime={post.isoDate}>{post.date}</time> &middot; {post.duration}</p></div>
                                <span className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-full border border-[#e3eaf2] text-[#00234b] transition-colors duration-300 group-hover:border-[#00234b] group-hover:bg-[#00234b] group-hover:text-white motion-reduce:transition-none" aria-hidden="true">{arrowIcon}</span>
                            </div>
                        </div>
                    </div>
                </article>
            ))}
        </div>
    </div>
</section>

<section className="px-5 pb-4 pt-8 sm:px-8 lg:pt-10" aria-labelledby="newsletter-heading">
    <div data-motion="scale" className="relative isolate mx-auto max-w-[1200px] overflow-hidden rounded-3xl bg-[#03152c] px-6 py-10 shadow-[0_32px_64px_-32px_rgba(3,21,44,0.65)] sm:px-10 sm:py-12 lg:px-14">
        <span className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_90%_at_100%_0%,rgba(59,143,217,0.32),transparent_60%),radial-gradient(ellipse_50%_80%_at_0%_100%,rgba(29,85,146,0.3),transparent_60%)]" aria-hidden="true" />
        <span className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_100%_at_85%_15%,#000,transparent)]" aria-hidden="true" />
        <span className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent)]" aria-hidden="true" />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:gap-16">
            <div data-motion="left" data-stagger="1" className="max-w-[580px]">
                <p className="mb-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8dc3f2]"><span className="size-1.5 rounded-full bg-[#8dc3f2] shadow-[0_0_0_4px_rgba(141,195,242,0.15)]" aria-hidden="true" />The VSSIT Solutions newsletter</p>
                <h2 id="newsletter-heading" className="text-[clamp(1.625rem,2.8vw,2.25rem)] font-semibold leading-tight tracking-[-0.025em] text-white">Stay informed. Stay connected.</h2>
                <p className="mt-4 max-w-[500px] text-sm leading-7 text-slate-300 sm:text-base">News, insights, and updates from VSSIT Solutions, delivered to your inbox.</p>
            </div>
            <div data-motion="right" data-stagger="2">
                <Newsletter />
            </div>
        </div>
    </div>
</section>
        </main>);
}

function Newsletter() {
  return <div className="w-full max-w-[300px]">
    <Link href="/sign-up" prefetch={false} className="group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#00234b] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#eaf1f9] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none">Sign up{arrowIcon}</Link>
    <p className="mt-4 text-xs leading-5 text-slate-400 lg:text-center">Your privacy matters. Read our <a href="https://visualsec.solutions/privacy.html" className="rounded-sm text-slate-200 underline underline-offset-2 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">privacy policy</a>.</p>
  </div>;
}
