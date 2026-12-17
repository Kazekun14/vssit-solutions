import type { Metadata } from "next";
import Link from "../top-navigation-link";
import { ContactMessage } from "./contact-message";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Get in touch with VisualSec. Send us a message, explore support resources, or call +63 956-188-6605. Viber and SMS are also available.",
};

const supportOptions = [
  {
    title: "Call us",
    description:
      "Speak directly with our team during business hours for consultations or support.",
    label: "+63 956-188-6605",
    href: "tel:+639561886605",
    isExternal: true,
    icon: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.79a2 2 0 0 1-.45 2.11L8.09 9.89a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.83.58 2.79.7A2 2 0 0 1 22 16.92Z" />
    ),
  },
  {
    title: "Chat via Viber or SMS",
    description:
      "Prefer messaging? Reach our engineering and client relations team on Viber or SMS.",
    label: "Send an SMS",
    href: "sms:+639561886605",
    isExternal: true,
    icon: (
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
    ),
  },
  {
    title: "Support center",
    description:
      "Browse frequently asked questions about licensing, deployments, and platforms.",
    label: "Browse FAQs",
    href: "/faqs",
    isExternal: false,
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
      </>
    ),
  },
  {
    title: "Explore platforms",
    description:
      "Looking for StarStream IPTV, VisionDNS, RadiusT, or AI Swarm? Browse our catalog.",
    label: "View Products",
    href: "/products",
    isExternal: false,
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
  },
];

export default function ContactPage() {
  return (
    <main className="flex-1 bg-white">
      {/* Clean #EEF4FC Editorial Hero Band */}
      <header
        aria-labelledby="contact-hero-heading"
        className="relative w-full overflow-hidden bg-[#EEF4FC] pb-12 pt-12 md:pb-16 md:pt-16"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Contact Hero Copy */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Contact Us
              </p>
              <h1
                id="contact-hero-heading"
                className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[36px] sm:leading-[46px] lg:text-[42px] lg:leading-[52px] [text-wrap:balance]"
              >
                Good things start with a conversation.
              </h1>
              <p className="mt-4 max-w-[560px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                We&apos;d love to hear from you. Reach out about network
                consultancy, software licensing, custom development, or
                technical support.
              </p>
            </div>

            {/* Right: Editorial Outlined Flat Vector Conversation Illustration */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center lg:col-span-5 lg:justify-end"
            >
              <svg
                className="h-auto w-full max-w-[400px] select-none"
                viewBox="0 0 400 240"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Soft Geometric Backdrop Shapes */}
                <rect
                  x="34"
                  y="24"
                  width="316"
                  height="182"
                  rx="18"
                  fill="#d6e5f3"
                />
                <circle cx="354" cy="44" r="24" fill="#94c3ff" />
                <rect
                  x="14"
                  y="162"
                  width="48"
                  height="48"
                  rx="12"
                  transform="rotate(-14 38 186)"
                  fill="#0064e0"
                />
                <circle cx="342" cy="198" r="15" fill="#34c79b" />

                {/* Main Message / Conversation Window Card */}
                <rect
                  x="56"
                  y="40"
                  width="224"
                  height="144"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="56"
                  y1="66"
                  x2="280"
                  y2="66"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="72" cy="53" r="3" fill="#0064e0" />
                <circle cx="83" cy="53" r="3" fill="#94c3ff" />
                <circle
                  cx="94"
                  cy="53"
                  r="3"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Incoming Chat Bubble */}
                <rect
                  x="72"
                  y="80"
                  width="126"
                  height="34"
                  rx="8"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="84" y="90" width="76" height="5" rx="2.5" fill="#333333" />
                <rect x="84" y="100" width="52" height="4.5" rx="2.25" fill="#94c3ff" />

                {/* Outgoing Reply Bubble */}
                <rect
                  x="126"
                  y="126"
                  width="136"
                  height="38"
                  rx="8"
                  fill="#0064e0"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="138" y="137" width="88" height="5" rx="2.5" fill="#FFFFFF" />
                <rect x="138" y="147" width="60" height="4.5" rx="2.25" fill="#bfdbfe" />

                {/* Floating Direct Support / Envelope Badge Card */}
                <g transform="rotate(4 300 132)">
                  <rect
                    x="236"
                    y="82"
                    width="128"
                    height="98"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  {/* Mail / Message Icon Tile */}
                  <rect
                    x="252"
                    y="98"
                    width="44"
                    height="36"
                    rx="8"
                    fill="#EEF4FC"
                    stroke="#333333"
                    strokeWidth="1.6"
                  />
                  <path
                    d="m256 104 18 13 18-13"
                    stroke="#0064e0"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Verified Green Online Dot */}
                  <circle
                    cx="336"
                    cy="112"
                    r="11"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.5"
                  />
                  <path
                    d="m331.5 112 3 3 6-6"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Abstract Contact Lines */}
                  <rect x="252" y="148" width="92" height="6" rx="3" fill="#333333" />
                  <rect x="252" y="160" width="64" height="5" rx="2.5" fill="#94c3ff" />
                </g>

                {/* Minimal Editorial Spark Lines */}
                <path
                  d="M368 78 378 71M372 90h11M368 102l9 5"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M30 74 20 68M28 86H17"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Main Contact Workspace: Direct Details + Message Form */}
      <div className="w-full bg-white py-12 md:py-16 lg:py-20">
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Column: Direct Contact Information */}
            <aside className="space-y-8 lg:col-span-5">
              <div>
                <h2 className="text-lg font-semibold leading-6 tracking-[-0.015em] text-[#333333]">
                  Direct contact
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#526477]">
                  Prefer to speak directly with an engineer or our client
                  relations team? Use our direct line below.
                </p>

                <dl className="mt-6 space-y-5 border-t border-black/[0.08] pt-6">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#526477]">
                      Phone, Viber &amp; SMS
                    </dt>
                    <dd className="mt-1">
                      <a
                        href="tel:+639561886605"
                        className="text-base font-semibold text-[#333333] transition-colors hover:text-[#0064e0]"
                      >
                        +63 956-188-6605
                      </a>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#526477]">
                      Service Coverage
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#333333]">
                      Philippines &middot; Serving ISPs, cooperatives, LGUs, and
                      enterprises nationwide
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#526477]">
                      What we can help with
                    </dt>
                    <dd className="mt-2">
                      <ul className="space-y-1.5 text-sm text-[#526477]">
                        <li>
                          &bull; GPON, DOCSIS, BGP &amp; server consultancy
                        </li>
                        <li>
                          &bull; StarStream IPTV, VisionDNS &amp; RadiusT
                          licensing
                        </li>
                        <li>
                          &bull; Custom software &amp; NVIDIA Jetson AI Swarm
                        </li>
                        <li>
                          &bull; Third-party software publishing inquiries
                        </li>
                      </ul>
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>

            {/* Right Column: Clean Message Form */}
            <div className="lg:col-span-7">
              <ContactMessage />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Help Options Band */}
      <section
        aria-labelledby="support-heading"
        className="w-full bg-[#F7F9FC] py-14 md:py-16"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
              Other Ways to Connect
            </p>
            <h2
              id="support-heading"
              className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-8"
            >
              A little help, your way.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {supportOptions.map((option) => (
              <article
                key={option.title}
                className="flex flex-col justify-between rounded-md border border-black/10 bg-white p-6 transition-colors hover:border-[#0064e0]/45"
              >
                <div>
                  <span className="inline-flex size-10 items-center justify-center rounded bg-[#EEF4FC] text-[#0064e0]">
                    <svg
                      aria-hidden="true"
                      className="size-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {option.icon}
                    </svg>
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-[#333333]">
                    {option.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#526477]">
                    {option.description}
                  </p>
                </div>

                <div className="mt-5 pt-2">
                  {option.isExternal ? (
                    <a
                      href={option.href}
                      className="inline-flex items-center text-sm font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                    >
                      {option.label}
                    </a>
                  ) : (
                    <Link
                      href={option.href}
                      className="inline-flex items-center text-sm font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                    >
                      {option.label}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
