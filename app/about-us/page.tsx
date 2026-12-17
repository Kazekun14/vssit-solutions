import type { Metadata } from "next";
import Image from "next/image";
import Link from "../top-navigation-link";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Our mission, our story, and the VisualSec engineering and support team: intelligent, automated, and secure digital infrastructure.",
};

const team = [
  {
    name: "Tishri Clarin",
    initials: "TC",
    role: "Founder & CEO · Team Lead",
    description:
      "Leads the team with network and software expertise, providing final technical direction.",
  },
  {
    name: "Jay Rolfe",
    initials: "JR",
    role: "Head of Network Support",
    description:
      "Oversees network support and infrastructure, helping keep systems connected.",
  },
  {
    name: "Justin Sumalpong",
    initials: "JS",
    role: "Software Development Lead",
    description:
      "Leads software development, guiding the team from implementation to delivery.",
  },
  {
    name: "Kurt Tangcay",
    initials: "KT",
    role: "Assistant Software Developer",
    description:
      "Supports implementation, testing, documentation, and day-to-day code development.",
  },
  {
    name: "Abegail Inao",
    initials: "AI",
    role: "Client Relations",
    description:
      "Coordinates support, client follow-ups, and accounting to keep communication clear.",
  },
  {
    name: "Jenny Clarin",
    initials: "JC",
    role: "Business Operations Manager",
    description:
      "Manages business operations and coordinates the work behind service delivery.",
  },
];

const engineeringPrinciples = [
  {
    number: "01",
    title: "Solve the real operational problem",
    description:
      "Every platform and consultation starts from real challenges faced by ISPs and network operators in the field.",
  },
  {
    number: "02",
    title: "Keep one source of truth",
    description:
      "We replace fragmented spreadsheets and disconnected tools with clear, unified systems.",
  },
  {
    number: "03",
    title: "Automate without hiding complexity",
    description:
      "Automation should make infrastructure easier to inspect and control, never harder.",
  },
  {
    number: "04",
    title: "Secure the interfaces and the data",
    description:
      "Security is built into every layer—from DNS filtering and VLAN isolation to encrypted licensing.",
  },
  {
    number: "05",
    title: "Make failure visible and recoverable",
    description:
      "Clear telemetry, logging, and predictable failover ensure teams can diagnose and recover fast.",
  },
  {
    number: "06",
    title: "Leave the system maintainable by humans",
    description:
      "Clean documentation, readable architectures, and practical handovers keep your team self-sufficient.",
  },
];

const focusAreas = [
  {
    title: "Technology Platforms",
    detail: "SystemT, RadiusT, StarStream IPTV, VisionDNS, and Network Analytics.",
  },
  {
    title: "Network Engineering",
    detail: "GPON, DOCSIS, BGP peering, MikroTik routing, and Linux optimization.",
  },
  {
    title: "AI + Security",
    detail: "NVIDIA Jetson AI Swarm nodes, AgentT research, and NTC-compliant DNS.",
  },
  {
    title: "People + Culture",
    detail: "Dedicated local engineering support and a healthy, collaborative team.",
  },
];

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

export default function AboutPage() {
  return (
    <main className="flex-1 bg-white">
      {/* Zocdoc-Inspired Mission Hero Band */}
      <header
        aria-labelledby="about-hero-heading"
        className="relative w-full overflow-hidden bg-[#EEF4FC] pb-14 pt-12 md:pb-20 md:pt-16 lg:pb-24 lg:pt-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Mission Copy & Section Links */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                About VisualSec &middot; Our Mission
              </p>
              <h1
                id="about-hero-heading"
                className="mt-3 text-[30px] font-semibold leading-[38px] tracking-[-0.02em] text-[#333333] sm:text-[38px] sm:leading-[48px] lg:text-[46px] lg:leading-[56px] [text-wrap:balance]"
              >
                Empowering networks through intelligent, reliable solutions.
              </h1>
              <p className="mt-5 max-w-[660px] text-base leading-7 text-[#526477] sm:text-lg sm:leading-8">
                At VisualSec, our mission is to simplify and
                secure the digital infrastructure of ISPs, enterprises, and
                communities. We believe advanced network systems, automation
                tools, and digital platforms should be accessible, reliable, and
                built for long-term resilience—smart, fast, and secure.
              </p>

              {/* Quick Section Links (Zocdoc About Sub-navigation Pattern) */}
              <nav
                aria-label="About page sections"
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <a
                  href="#our-story"
                  className="inline-flex h-10 items-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                >
                  Read Our Story
                </a>
                <a
                  href="#principles"
                  className="inline-flex h-10 items-center rounded border border-[#333333]/20 bg-white px-4 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
                >
                  How We Build
                </a>
                <a
                  href="#our-team"
                  className="inline-flex h-10 items-center rounded border border-[#333333]/20 bg-white px-4 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
                >
                  Meet Our Team
                </a>
              </nav>
            </div>

            {/* Right: Editorial Outlined Flat Vector Illustration & Geometric Shapes */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center lg:col-span-5 lg:justify-end"
            >
              <svg
                className="h-auto w-full max-w-[440px] select-none"
                viewBox="0 0 440 310"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Soft Geometric Backdrop Shapes */}
                <rect
                  x="38"
                  y="36"
                  width="344"
                  height="226"
                  rx="20"
                  fill="#d6e5f3"
                />
                <circle cx="386" cy="56" r="28" fill="#94c3ff" />
                <rect
                  x="16"
                  y="214"
                  width="56"
                  height="56"
                  rx="14"
                  transform="rotate(-14 44 242)"
                  fill="#0064e0"
                />
                <circle cx="372" cy="256" r="18" fill="#34c79b" />

                {/* Main Network & Infrastructure Architecture Card */}
                <rect
                  x="62"
                  y="56"
                  width="248"
                  height="170"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="62"
                  y1="84"
                  x2="310"
                  y2="84"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="80" cy="70" r="3.5" fill="#0064e0" />
                <circle cx="92" cy="70" r="3.5" fill="#94c3ff" />
                <circle
                  cx="104"
                  cy="70"
                  r="3.5"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Connected Network Mesh Inside Card */}
                <path
                  d="M118 128 L186 112 L254 134 L224 186 L138 182 Z"
                  stroke="#0064e0"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M186 112 L182 152 M118 128 L182 152 M254 134 L182 152 M138 182 L182 152 M224 186 L182 152"
                  stroke="#94c3ff"
                  strokeWidth="1.75"
                />
                {/* Center Shield Hub */}
                <circle
                  cx="182"
                  cy="152"
                  r="20"
                  fill="#0064e0"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <path
                  d="m175 152 4.5 4.5 9.5-9.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Outer Network Nodes */}
                <circle cx="118" cy="128" r="7" fill="#FFFFFF" stroke="#333333" strokeWidth="1.75" />
                <circle cx="186" cy="112" r="7" fill="#FFFFFF" stroke="#333333" strokeWidth="1.75" />
                <circle cx="254" cy="134" r="7" fill="#FFFFFF" stroke="#333333" strokeWidth="1.75" />
                <circle cx="224" cy="186" r="7" fill="#FFFFFF" stroke="#333333" strokeWidth="1.75" />
                <circle cx="138" cy="182" r="7" fill="#FFFFFF" stroke="#333333" strokeWidth="1.75" />

                {/* Floating People / Team Collaboration Card */}
                <g transform="rotate(3 324 186)">
                  <rect
                    x="252"
                    y="128"
                    width="148"
                    height="122"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  {/* Three Minimal Team Avatars */}
                  <circle
                    cx="290"
                    cy="166"
                    r="15"
                    fill="#EEF4FC"
                    stroke="#333333"
                    strokeWidth="1.6"
                  />
                  <circle cx="290" cy="162" r="4.5" fill="#0064e0" />
                  <path
                    d="M281 174c1.8-3.8 5-5.5 9-5.5s7.2 1.7 9 5.5"
                    stroke="#0064e0"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />

                  <circle
                    cx="326"
                    cy="160"
                    r="17"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.6"
                  />
                  <circle cx="326" cy="155.5" r="5" fill="#FFFFFF" />
                  <path
                    d="M316 169.5c2-4.2 5.6-6 10-6s8 1.8 10 6"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />

                  <circle
                    cx="362"
                    cy="166"
                    r="15"
                    fill="#d6e5f3"
                    stroke="#333333"
                    strokeWidth="1.6"
                  />
                  <circle cx="362" cy="162" r="4.5" fill="#333333" />
                  <path
                    d="M353 174c1.8-3.8 5-5.5 9-5.5s7.2 1.7 9 5.5"
                    stroke="#333333"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />

                  {/* Abstract Card Lines */}
                  <rect x="274" y="198" width="104" height="7" rx="3.5" fill="#333333" />
                  <rect x="274" y="213" width="76" height="6" rx="3" fill="#94c3ff" />
                  <rect x="274" y="226" width="54" height="5" rx="2.5" fill="#d6e5f3" />
                </g>

                {/* Minimal Editorial Spark Accent Lines */}
                <path
                  d="M404 94 414 87M408 106h12M404 118l10 5"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M34 94 24 88M32 106H20"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Section 2: Our Story — The Beginning */}
      <section
        id="our-story"
        aria-labelledby="founding-heading"
        className="w-full scroll-mt-20 bg-white py-14 md:py-20 lg:py-24"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <figure className="lg:col-span-6">
              <div className="overflow-hidden rounded-md border border-black/10 bg-[#F7F9FC]">
                <Image
                  src="/images/about/team.jpg"
                  alt="Three VisualSec team members together at their office workstations"
                  width={2048}
                  height={1536}
                  priority
                  sizes="(min-width: 1280px) 680px, (min-width: 1024px) 50vw, 100vw"
                  className="h-auto w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 text-xs font-medium text-[#526477]">
                The people behind the solutions.
              </figcaption>
            </figure>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Our Story &middot; The Beginning
              </p>
              <h2
                id="founding-heading"
                className="mt-2.5 text-[26px] font-semibold leading-[34px] tracking-[-0.02em] text-[#333333] sm:text-[32px] sm:leading-[42px]"
              >
                Built on expertise. Driven by purpose.
              </h2>
              <p className="mt-4 text-base leading-7 text-[#526477] sm:leading-8">
                VisualSec was born from a vision to revolutionize the way
                ISPs and enterprises manage, protect, and scale their networks.
                Founded by engineers and innovators with years of hands-on
                experience in the field, our journey began with one goal: to
                bring intelligent, automated, and secure digital infrastructure
                to every corner of the Philippines and beyond.
              </p>
              <p className="mt-4 text-base leading-7 text-[#526477] sm:leading-8">
                What started as a passion for solving complex problems in real
                ISP deployments has grown into a mission-driven engineering
                company trusted by regional providers, cooperatives, and
                enterprises across the nation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Our Journey — What Comes Next */}
      <section
        aria-labelledby="growth-heading"
        className="w-full bg-[#F7F9FC] py-14 md:py-20 lg:py-24"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Our Journey &middot; What Comes Next
              </p>
              <h2
                id="growth-heading"
                className="mt-2.5 text-[26px] font-semibold leading-[34px] tracking-[-0.02em] text-[#333333] sm:text-[32px] sm:leading-[42px]"
              >
                Growing together. Building what&apos;s next.
              </h2>
              <p className="mt-4 text-base leading-7 text-[#526477] sm:leading-8">
                From our humble beginnings to becoming a trusted technology
                partner for ISPs and enterprises, VisualSec continues to
                grow with purpose. Our journey is fueled by innovation,
                integrity, and a relentless drive to empower digital
                infrastructure across the nation.
              </p>

              {/* Four Focus Pillars */}
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {focusAreas.map((area) => (
                  <div
                    key={area.title}
                    className="rounded-md border border-black/10 bg-white p-5"
                  >
                    <h3 className="text-sm font-semibold text-[#333333]">
                      {area.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-[#526477]">
                      {area.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <figure className="mx-auto w-full max-w-[420px] lg:col-span-5 lg:max-w-none">
              <div className="overflow-hidden rounded-md border border-black/10 bg-white">
                <Image
                  src="/images/about/growth-and-beyond.jpg"
                  alt="VisualSec team collaborating on network equipment and cabling in the office"
                  width={1536}
                  height={2048}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  className="aspect-[4/5] h-auto w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 text-xs font-medium text-[#526477]">
                Shared knowledge. Hands-on progress.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Section 4: Engineering Principles */}
      <section
        id="principles"
        aria-labelledby="principles-heading"
        className="w-full scroll-mt-20 bg-[#EEF4FC] py-14 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="max-w-[680px]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
              How We Build
            </p>
            <h2
              id="principles-heading"
              className="mt-2.5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#333333] sm:text-[30px] sm:leading-[38px]"
            >
              Simple enough to understand, powerful enough to operate.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
              Six engineering rules that guide every network deployment,
              software platform, and client engagement at VisualSec.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {engineeringPrinciples.map((rule) => (
              <li
                key={rule.number}
                className="rounded-md border border-black/10 bg-white p-6"
              >
                <span className="inline-flex size-8 items-center justify-center rounded bg-[#EEF4FC] text-xs font-bold text-[#0064e0]">
                  {rule.number}
                </span>
                <h3 className="mt-4 text-base font-semibold leading-6 text-[#333333]">
                  {rule.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#526477]">
                  {rule.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Section 5: Leadership & Team (Zocdoc Leadership Grid) */}
      <section
        id="our-team"
        aria-labelledby="team-heading"
        className="w-full scroll-mt-20 bg-white py-14 md:py-20 lg:py-24"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="flex flex-col justify-between gap-4 border-b border-black/[0.08] pb-7 md:flex-row md:items-end">
            <div className="max-w-[560px]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Our Team
              </p>
              <h2
                id="team-heading"
                className="mt-2.5 text-[26px] font-semibold leading-[34px] tracking-[-0.02em] text-[#333333] sm:text-[32px] sm:leading-[42px]"
              >
                The people behind your next step.
              </h2>
            </div>
            <p className="max-w-[440px] text-sm leading-6 text-[#526477] sm:text-base">
              Network specialists, software developers, and client support
              professionals working together to keep your business connected.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <article
                key={member.name}
                className="flex flex-col rounded-md border border-black/10 bg-white p-6 transition-colors hover:border-[#0064e0]/45"
              >
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-12 shrink-0 items-center justify-center rounded bg-[#EEF4FC] text-sm font-bold text-[#0064e0]"
                  >
                    {member.initials}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold leading-6 text-[#333333]">
                      {member.name}
                    </h3>
                    <p className="truncate text-xs font-semibold text-[#0064e0]">
                      {member.role}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#526477]">
                  {member.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Clean Consultation / Exploration CTA Band */}
      <section
        aria-labelledby="about-cta-heading"
        className="w-full bg-[#F7F9FC] py-14 md:py-16"
      >
        <div className="mx-auto flex w-full max-w-[1568px] flex-col justify-between gap-6 px-6 md:flex-row md:items-center lg:px-16">
          <div className="max-w-[600px]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
              Partner With VisualSec
            </p>
            <h2
              id="about-cta-heading"
              className="mt-2 text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-[34px]"
            >
              Ready to build a smarter, more resilient network?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#526477] sm:text-base">
              Explore our software catalog or connect with our engineering team
              to discuss your infrastructure, broadcasting, or software goals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:shrink-0">
            <Link
              href="/contact-us"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
            >
              Contact Us
              {arrowIcon}
            </Link>
            <Link
              href="/products"
              className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white px-6 text-base font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
            >
              Explore Products
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
