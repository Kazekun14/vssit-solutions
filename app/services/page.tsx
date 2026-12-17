import type { Metadata } from "next";
import Link from "../top-navigation-link";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore VisualSec services across network infrastructure, network consultancy, digital broadcasting, and custom software development for Philippine ISPs, LGUs, and enterprises.",
};

interface CoreServiceDetail {
  id: string;
  number: string;
  label: string;
  title: string;
  summary: string;
  details: string;
  deliverables: string[];
  relatedLinks: { label: string; href: string }[];
  visual: React.ReactNode;
}

const arrowIcon = (
  <svg
    className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

const checkIcon = (
  <svg
    className="mt-0.5 size-4 shrink-0 text-[#0064e0]"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
      clipRule="evenodd"
    />
  </svg>
);

const corePillars = [
  {
    id: "network-infrastructure",
    number: "01",
    title: "Network Infrastructure",
    summary:
      "GPON, DOCSIS, BGP peering, MikroTik routing architecture, server optimization, and NTC-compliant protective DNS.",
    icon: (
      <svg
        className="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="8" y="3" width="8" height="6" rx="1.5" />
        <path d="M12 9v5M5 17v-3h14v3" />
        <rect x="2" y="17" width="6" height="4" rx="1" />
        <rect x="16" y="17" width="6" height="4" rx="1" />
      </svg>
    ),
  },
  {
    id: "digital-broadcasting",
    number: "02",
    title: "Digital Broadcasting",
    summary:
      "Turnkey IPTV headend servers, multicast VLAN tuning, link bonding, and branded mobile and smart TV streaming apps.",
    icon: (
      <svg
        className="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="m10 8 5 3-5 3V8ZM8 21h8m-4-4v4" />
      </svg>
    ),
  },
  {
    id: "software-development",
    number: "03",
    title: "Software Development",
    summary:
      "Custom web portals, automated ISP billing and provisioning systems, QR payment APIs, and edge AI operational tools.",
    icon: (
      <svg
        className="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />
      </svg>
    ),
  },
];

const coreServiceDetails: CoreServiceDetail[] = [
  {
    id: "network-infrastructure",
    number: "01",
    label: "Network Infrastructure",
    title: "Carrier-grade network architecture, routing, and DNS security.",
    summary:
      "Designed for Philippine ISPs, cable operators, LGUs, and enterprises that require resilient uptime, clean Layer 2/Layer 3 segmentation, and predictable throughput at scale.",
    details:
      "From core BGP peering and GPON/DOCSIS access topology to MikroTik DHCP/PPPoE queue tuning and protective DNS filtering, our engineers harden every hop of your network and optimize your underlying Linux and routing servers.",
    deliverables: [
      "GPON & DOCSIS access network architecture",
      "BGP peering & redundant core routing design",
      "MikroTik DHCP, PPPoE & queue optimization",
      "DNSSEC, threat filtering & NTC-compliant logging",
      "Linux server tuning, failover & link bonding",
      "OLT VLAN isolation & aggregation hardening",
    ],
    relatedLinks: [
      { label: "Explore VisionDNS", href: "/products?app=visiondns" },
    ],
    visual: (
      <svg
        className="h-auto w-full max-w-[420px] select-none"
        viewBox="0 0 420 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="20" y="20" width="380" height="220" rx="12" fill="#EEF4FD" />
        {/* Core Router Node */}
        <rect
          x="145"
          y="42"
          width="130"
          height="58"
          rx="8"
          fill="#FFFFFF"
          stroke="#333333"
          strokeWidth="2"
        />
        <circle cx="165" cy="71" r="10" fill="#0064e0" />
        <path
          d="m161 71 2.8 2.8 5.2-5.4"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="184" y="61" width="72" height="7" rx="3.5" fill="#333333" />
        <rect x="184" y="74" width="48" height="5" rx="2.5" fill="#94c3ff" />

        {/* Routing Lines */}
        <path
          d="M210 100v26M92 126h236M92 126v26M210 126v26M328 126v26"
          stroke="#0064e0"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* 3 Access / Security Nodes */}
        {[
          { x: 42, label: "GPON / OLT" },
          { x: 160, label: "BGP Core" },
          { x: 278, label: "VisionDNS" },
        ].map((node) => (
          <g key={node.label}>
            <rect
              x={node.x}
              y="152"
              width="100"
              height="62"
              rx="8"
              fill="#FFFFFF"
              stroke="#333333"
              strokeWidth="1.8"
            />
            <rect
              x={node.x + 14}
              y="168"
              width="32"
              height="6"
              rx="3"
              fill="#0064e0"
            />
            <rect
              x={node.x + 14}
              y="181"
              width="68"
              height="6"
              rx="3"
              fill="#333333"
            />
            <rect
              x={node.x + 14}
              y="194"
              width="48"
              height="5"
              rx="2.5"
              fill="#d6e5f3"
            />
          </g>
        ))}
      </svg>
    ),
  },
  {
    id: "digital-broadcasting",
    number: "02",
    label: "Digital Broadcasting",
    title: "Turnkey IPTV headends and branded streaming experiences.",
    summary:
      "Deliver smooth, high-definition digital television across Android TV, set-top boxes, and mobile devices with infrastructure built for local ISP and cooperative deployments.",
    details:
      "We deploy secure bootable IPTV server OS headends with encrypted license validation and vCLI administration, paired with customizable client applications featuring channel overlays, resume playback, and real-time analytics.",
    deliverables: [
      "Bootable IPTV server OS & vCLI dashboard",
      "Branded Android TV & mobile viewing apps",
      "Channel overlays, EPG & resume playback",
      "Multicast VLAN isolation & IGMP snooping",
      "Encrypted license validation & stream security",
      "User profiles & real-time viewing analytics",
    ],
    relatedLinks: [
      { label: "Explore StarStream IPTV", href: "/products?app=starstream-iptv" },
      { label: "StarStream Server", href: "/products?app=starstream-server" },
    ],
    visual: (
      <svg
        className="h-auto w-full max-w-[420px] select-none"
        viewBox="0 0 420 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="20" y="20" width="380" height="220" rx="12" fill="#EEF4FD" />
        {/* Smart TV / Broadcast Screen */}
        <rect
          x="46"
          y="46"
          width="238"
          height="148"
          rx="10"
          fill="#FFFFFF"
          stroke="#333333"
          strokeWidth="2"
        />
        <rect x="60" y="60" width="210" height="104" rx="6" fill="#d6e5f3" />
        {/* Play Button */}
        <circle
          cx="165"
          cy="112"
          r="24"
          fill="#0064e0"
          stroke="#333333"
          strokeWidth="1.8"
        />
        <path d="m159 102 16 10-16 10v-20Z" fill="#FFFFFF" />
        {/* Progress Bar */}
        <rect x="60" y="174" width="136" height="6" rx="3" fill="#0064e0" />
        <rect x="202" y="174" width="68" height="6" rx="3" fill="#d6e5f3" />
        <path
          d="M140 194v16m50-16v16M122 210h86"
          stroke="#333333"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Mobile Companion Device */}
        <rect
          x="298"
          y="74"
          width="76"
          height="136"
          rx="10"
          fill="#FFFFFF"
          stroke="#333333"
          strokeWidth="2"
        />
        <rect x="308" y="88" width="56" height="58" rx="6" fill="#0064e0" />
        <path d="m331 108 13 9-13 9v-18Z" fill="#FFFFFF" />
        <rect x="308" y="158" width="44" height="6" rx="3" fill="#333333" />
        <rect x="308" y="170" width="54" height="5" rx="2.5" fill="#94c3ff" />
        <rect x="308" y="182" width="36" height="5" rx="2.5" fill="#d6e5f3" />
      </svg>
    ),
  },
  {
    id: "software-development",
    number: "03",
    label: "Software Development",
    title: "Custom portals, automated ISP billing, and edge AI systems.",
    summary:
      "Full-cycle web, mobile, and backend software engineering built around real operational workflows—eliminating manual bottlenecks across billing, provisioning, and customer support.",
    details:
      "Whether you need automated subscriber bandwidth provisioning with QR payment integrations or NVIDIA Jetson-powered AI nodes for network diagnostics, we build maintainable software tailored to your stack.",
    deliverables: [
      "Automated ISP billing & job-order systems",
      "Auto-disconnection & reconnection workflows",
      "Online & QR code payment API integration",
      "Custom web portals, dashboards & APIs",
      "NVIDIA Jetson edge AI & support automation",
      "Third-party system integration & maintenance",
    ],
    relatedLinks: [
      { label: "Explore RadiusT", href: "/products?app=radiust" },
      { label: "Explore AI Swarm", href: "/products?app=ai-swarm" },
    ],
    visual: (
      <svg
        className="h-auto w-full max-w-[420px] select-none"
        viewBox="0 0 420 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="20" y="20" width="380" height="220" rx="12" fill="#EEF4FD" />
        {/* Main App Window */}
        <rect
          x="48"
          y="44"
          width="244"
          height="168"
          rx="10"
          fill="#FFFFFF"
          stroke="#333333"
          strokeWidth="2"
        />
        <line
          x1="48"
          y1="70"
          x2="292"
          y2="70"
          stroke="#333333"
          strokeWidth="1.75"
        />
        <circle cx="64" cy="57" r="3.5" fill="#0064e0" />
        <circle cx="76" cy="57" r="3.5" fill="#94c3ff" />
        <circle cx="88" cy="57" r="3.5" fill="#d6e5f3" stroke="#333333" strokeWidth="1" />

        {/* Code & Dashboard Blocks */}
        <rect x="66" y="88" width="68" height="7" rx="3.5" fill="#0064e0" />
        <rect x="142" y="88" width="96" height="7" rx="3.5" fill="#d6e5f3" />
        <rect x="66" y="106" width="118" height="6" rx="3" fill="#333333" />
        <rect x="66" y="120" width="164" height="6" rx="3" fill="#94c3ff" />
        <rect x="66" y="134" width="92" height="6" rx="3" fill="#d6e5f3" />

        <rect
          x="66"
          y="156"
          width="88"
          height="36"
          rx="6"
          fill="#EEF4FD"
          stroke="#333333"
          strokeWidth="1.5"
        />
        <rect x="78" y="166" width="36" height="6" rx="3" fill="#0064e0" />
        <rect x="78" y="178" width="58" height="5" rx="2.5" fill="#333333" />

        <rect
          x="166"
          y="156"
          width="106"
          height="36"
          rx="6"
          fill="#0064e0"
          stroke="#333333"
          strokeWidth="1.5"
        />
        <rect x="180" y="170" width="76" height="7" rx="3.5" fill="#FFFFFF" />

        {/* Floating API / Automation Card */}
        <rect
          x="262"
          y="88"
          width="112"
          height="96"
          rx="10"
          fill="#FFFFFF"
          stroke="#333333"
          strokeWidth="2"
        />
        <circle cx="290" cy="116" r="12" fill="#0064e0" />
        <path
          d="m285 116 3 3 6-6"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="310" y="110" width="48" height="6" rx="3" fill="#333333" />
        <rect x="310" y="121" width="34" height="5" rx="2.5" fill="#94c3ff" />
        <rect x="278" y="144" width="80" height="6" rx="3" fill="#d6e5f3" />
        <rect x="278" y="157" width="62" height="6" rx="3" fill="#94c3ff" />
      </svg>
    ),
  },
];

const detailedServices = [
  {
    category: "Network Infrastructure",
    title: "Network Consultancy",
    description:
      "Expert consulting for GPON, DOCSIS, BGP, routing design, and server optimization tailored for Philippine ISPs.",
    highlights: ["GPON & DOCSIS", "BGP & Routing", "Server Optimization"],
  },
  {
    category: "Network Infrastructure",
    title: "Protective DNS & Network Security",
    description:
      "Turnkey DNS-layer threat filtering, DNSSEC validation, Layer 2 VLAN segmentation, and NTC-compliant logging for ISPs, LGUs, and enterprises.",
    highlights: ["DNSSEC & Filtering", "NTC Logging", "VLAN Hardening"],
  },
  {
    category: "Digital Broadcasting",
    title: "IPTV Headend & Multicast Engineering",
    description:
      "Deployment of bootable IPTV server headends with vCLI management, link bonding, and IGMP snooping tuned for smooth fiber delivery.",
    highlights: ["Bootable Server ISO", "Multicast Tuning", "Link Bonding"],
  },
  {
    category: "Digital Broadcasting",
    title: "Branded IPTV & Streaming Applications",
    description:
      "Custom-branded mobile and smart TV streaming apps supporting channel overlays, resume playback, user profiles, and live analytics.",
    highlights: ["Android TV & Mobile", "Custom Branding", "Real-Time Analytics"],
  },
  {
    category: "Software Development",
    title: "ISP Billing & Provisioning Automation",
    description:
      "Automated subscriber management covering job orders, bandwidth provisioning, automatic disconnection/reconnection, and QR payment APIs.",
    highlights: ["Bandwidth Provisioning", "Auto-Reconnection", "QR Payment APIs"],
  },
  {
    category: "Software Development",
    title: "Edge AI & Custom Platform Engineering",
    description:
      "NVIDIA Jetson-powered AI Swarm nodes for customer support, network diagnostics, and bespoke web or backend applications for your team.",
    highlights: ["NVIDIA Jetson Nodes", "Custom Portals", "API Integrations"],
  },
];

const processSteps = [
  {
    step: "01",
    title: "Technical Discovery",
    description:
      "We assess your existing network topology, subscriber volume, broadcast requirements, or software bottlenecks.",
  },
  {
    step: "02",
    title: "Architecture & Scope",
    description:
      "You receive a clear engineering plan covering hardware sizing, routing or software design, licensing, and milestones.",
  },
  {
    step: "03",
    title: "Build, Configure & Test",
    description:
      "Our engineers build, harden, and validate configurations, streams, and integrations before production cutover.",
  },
  {
    step: "04",
    title: "Rollout & Local Support",
    description:
      "We deploy cleanly with operational documentation, staff handover, and responsive Philippine engineering support.",
  },
];

const trustHighlights = [
  {
    title: "Built for Philippine ISPs",
    detail: "Field-tested across regional fiber, cable, and cooperative networks.",
  },
  {
    title: "NTC-Compliant Readiness",
    detail: "Protective DNS logging and security practices aligned with local standards.",
  },
  {
    title: "Turnkey Handover",
    detail: "Complete documentation, vCLI/admin walkthroughs, and clean knowledge transfer.",
  },
  {
    title: "Direct Engineering Line",
    detail: "Work directly with the network and software engineers building your system.",
  },
];

export default function ServicesPage() {
  return (
    <main className="flex-1">
      {/* Editorial Hero & 3 Core Pillars (Zocdoc "How It Works" Inspired — No Video Hero) */}
      <header
        aria-labelledby="services-hero-heading"
        className="w-full pb-14 pt-12 md:pb-16 md:pt-16 lg:pb-20 lg:pt-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="mx-auto max-w-[780px] text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
              VisualSec Engineering Services
            </p>
            <h1
              id="services-hero-heading"
              className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] md:text-[36px] md:leading-[46px] lg:text-[42px] lg:leading-[52px] [text-wrap:balance]"
            >
              Network infrastructure, digital broadcasting, and software built to scale.
            </h1>
            <p className="mx-auto mt-4 max-w-[640px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
              From GPON, DOCSIS, and BGP network consultancy to turnkey IPTV
              headends and custom ISP software, VisualSec helps operators and
              enterprises deploy reliable systems with clarity.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/contact-us"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
              >
                Request a Consultation
                {arrowIcon}
              </Link>
              <Link
                href="/products"
                className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white/90 px-6 text-base font-semibold leading-[26px] text-[#333333] transition-colors duration-200 hover:border-[#333333] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
              >
                Explore Product Store
              </Link>
            </div>
          </div>

          {/* 3-Column Core Value Pillars */}
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 lg:mt-14">
            {corePillars.map((pillar) => (
              <a
                key={pillar.id}
                href={`#${pillar.id}`}
                className="group flex flex-col justify-between rounded-md border border-black/10 bg-white/95 p-6 text-left transition-colors duration-150 hover:border-[#0064e0]/50 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded bg-[#EEF4FD] text-[#0064e0]">
                      {pillar.icon}
                    </span>
                    <span className="text-xs font-semibold tracking-[0.14em] text-[#526477]">
                      {pillar.number}
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                    {pillar.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[#526477]">
                    {pillar.summary}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0064e0]">
                  View details
                  {arrowIcon}
                </span>
              </a>
            ))}
          </div>
        </div>
      </header>

      {/* Alternating Deep-Dive Sections for the 3 Main Services */}
      <section
        aria-label="Core service breakdowns"
        className="w-full bg-white py-14 md:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] space-y-16 px-6 lg:space-y-24 lg:px-16">
          {coreServiceDetails.map((service, index) => {
            const isReversed = index % 2 === 1;
            return (
              <article
                key={service.id}
                id={service.id}
                className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-12 lg:gap-14"
              >
                {/* Text Column */}
                <div
                  className={`lg:col-span-6 ${isReversed ? "lg:order-2" : ""}`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    {service.number} &middot; {service.label}
                  </p>
                  <h2 className="mt-2.5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#333333] sm:text-[28px] sm:leading-[38px] [text-wrap:balance]">
                    {service.title}
                  </h2>
                  <p className="mt-4 text-sm leading-6 text-[#333333]/85 sm:text-base sm:leading-[26px]">
                    {service.summary}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-[#526477] sm:text-[15px] sm:leading-7">
                    {service.details}
                  </p>

                  {/* Structured Deliverables Checklist */}
                  <ul
                    aria-label={`${service.label} deliverables`}
                    className="mt-6 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-black/[0.08] pt-5 sm:grid-cols-2"
                  >
                    {service.deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm leading-6 text-[#333333]"
                      >
                        {checkIcon}
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Related Platforms */}
                  <div className="mt-6 flex flex-wrap items-center gap-5">
                    {service.relatedLinks.map((rel) => (
                      <Link
                        key={rel.href}
                        href={rel.href}
                        className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#0064e0] transition-colors hover:text-[#0052b8] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0064e0]"
                      >
                        <span>{rel.label}</span>
                        {arrowIcon}
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Editorial Visual Column */}
                <div
                  className={`flex items-center justify-center lg:col-span-6 ${
                    isReversed ? "lg:order-1" : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-center rounded-md border border-black/10 bg-[#F7F9FC] p-6 sm:p-8">
                    {service.visual}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Detailed Services List (Including Network Consultancy) */}
      <section
        id="detailed-services"
        aria-labelledby="detailed-services-heading"
        className="w-full scroll-mt-20 bg-[#EEF4FD] py-14 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="max-w-[680px]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
              Detailed Services List
            </p>
            <h2
              id="detailed-services-heading"
              className="mt-2.5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#333333] md:text-[30px] md:leading-[38px] [text-wrap:balance]"
            >
              Specialized engineering services for every layer of your stack.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
              Commission a focused engagement or combine consultancy,
              broadcasting, and custom software into a single turnkey delivery.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {detailedServices.map((service) => (
              <article
                key={service.title}
                className="flex flex-col justify-between rounded-md border border-black/10 bg-white p-6 transition-colors hover:border-[#0064e0]/45"
              >
                <div>
                  <span className="inline-block rounded bg-[#EEF4FD] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                    {service.category}
                  </span>
                  <h3 className="mt-3.5 text-[17px] font-semibold leading-6 tracking-[-0.015em] text-[#333333]">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#526477]">
                    {service.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-black/[0.07] pt-4">
                  {service.highlights.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-black/10 bg-[#F7F9FC] px-2.5 py-0.5 text-[11.5px] font-medium text-[#333333]/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Step-by-Step Walkthrough (Zocdoc "How It Works" Process Section) */}
      <section
        id="how-we-work"
        aria-labelledby="process-heading"
        className="w-full scroll-mt-20 bg-white py-14 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="flex flex-col justify-between gap-4 border-b border-black/[0.08] pb-7 md:flex-row md:items-end">
            <div className="max-w-[600px]">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                How We Work
              </p>
              <h2
                id="process-heading"
                className="mt-2.5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#333333] md:text-[30px] md:leading-[38px]"
              >
                From technical assessment to dependable production delivery.
              </h2>
            </div>
            <p className="max-w-[400px] text-sm leading-6 text-[#526477]">
              A transparent, engineering-led engagement process designed to keep
              schedules predictable and systems maintainable.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((item) => (
              <li
                key={item.step}
                className="flex flex-col rounded-md border border-black/10 bg-[#F7F9FC] p-6"
              >
                <span className="inline-flex size-9 items-center justify-center rounded bg-[#0064e0] text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold leading-6 tracking-[-0.015em] text-[#333333]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#526477]">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust & Consultation CTA Band */}
      <section
        aria-labelledby="consultation-heading"
        className="w-full bg-[#F7F9FC] py-14 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                Start a Consultation
              </p>
              <h2
                id="consultation-heading"
                className="mt-2.5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#333333] md:text-[30px] md:leading-[38px] [text-wrap:balance]"
              >
                Let&apos;s plan your next network, broadcast, or software project.
              </h2>
              <p className="mt-3.5 max-w-[520px] text-sm leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                Share your current setup and operational goals. Our engineers
                will help scope a practical, cost-effective path forward.
              </p>
              <p className="mt-2.5 text-xs font-medium text-[#526477]">
                Direct line: +63 956-188-6605 &middot; Viber and SMS available
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/contact-us"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                >
                  Request a Consultation
                  {arrowIcon}
                </Link>
                <a
                  href="tel:+639561886605"
                  className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white px-6 text-base font-semibold leading-[26px] text-[#333333] transition-colors duration-200 hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
                >
                  Call Us
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              {trustHighlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-md border border-black/10 bg-white p-5"
                >
                  <div className="flex items-start gap-2.5">
                    {checkIcon}
                    <div>
                      <h3 className="text-sm font-semibold leading-5 text-[#333333]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-5 text-[#526477]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
