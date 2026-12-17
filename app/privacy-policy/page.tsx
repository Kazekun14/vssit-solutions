import type { Metadata } from "next";
import Link from "../top-navigation-link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "Privacy Policy for VisualSec Solutions outlining the types of personal information we collect, how we use it, and the measures we take to protect it.",
};

const tocItems = [
  { id: "information-we-collect", number: "01", label: "Information We Collect" },
  {
    id: "how-we-use-your-information",
    number: "02",
    label: "How We Use Your Information",
  },
  {
    id: "sharing-your-information",
    number: "03",
    label: "Sharing Your Information",
  },
  { id: "data-security", number: "04", label: "Data Security" },
  { id: "your-rights", number: "05", label: "Your Rights" },
  {
    id: "changes-to-this-policy",
    number: "06",
    label: "Changes to This Policy",
  },
] as const;

const usagePurposes = [
  "Provide and manage services",
  "Respond to inquiries and support requests",
  "Send important updates, promotional content (only with your consent)",
  "Improve our services and user experience",
] as const;

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-white">
      {/* Clean #EEF4FC Editorial Header Band */}
      <header
        aria-labelledby="privacy-hero-heading"
        className="relative w-full overflow-hidden bg-[#EEF4FC] pb-12 pt-12 md:pb-14 md:pt-16"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Heading, Intro & Last Updated */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Legal
              </p>
              <h1
                id="privacy-hero-heading"
                className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[36px] sm:leading-[46px] lg:text-[42px] lg:leading-[52px]"
              >
                Privacy Policy
              </h1>
              <p className="mt-3.5 max-w-[620px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                At VisualSec Solutions, we take your privacy seriously. This
                privacy policy outlines the types of personal information we
                collect, how we use it, and the measures we take to protect it.
              </p>

              <p className="mt-6 inline-flex w-fit items-center gap-2 rounded border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#526477]">
                <span className="font-semibold text-[#333333]">
                  Last updated:
                </span>
                <span>June 2025</span>
              </p>
            </div>

            {/* Right: Editorial Outlined Flat Vector Privacy & Data Security Illustration */}
            <div
              aria-hidden="true"
              className="hidden items-center justify-end lg:col-span-5 lg:flex"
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
                  width="318"
                  height="182"
                  rx="18"
                  fill="#d6e5f3"
                />
                <circle cx="356" cy="44" r="24" fill="#94c3ff" />
                <rect
                  x="14"
                  y="162"
                  width="48"
                  height="48"
                  rx="12"
                  transform="rotate(-14 38 186)"
                  fill="#0064e0"
                />
                <circle cx="344" cy="198" r="15" fill="#34c79b" />

                {/* Main Privacy Controls Card */}
                <rect
                  x="62"
                  y="38"
                  width="216"
                  height="152"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="62"
                  y1="64"
                  x2="278"
                  y2="64"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="78" cy="51" r="3" fill="#0064e0" />
                <circle cx="89" cy="51" r="3" fill="#94c3ff" />
                <circle
                  cx="100"
                  cy="51"
                  r="3"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Privacy Toggle Rows */}
                <rect
                  x="78"
                  y="80"
                  width="184"
                  height="28"
                  rx="7"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="90" y="91" width="88" height="6" rx="3" fill="#333333" />
                <rect x="224" y="87" width="26" height="14" rx="7" fill="#0064e0" />
                <circle cx="243" cy="94" r="4.5" fill="#FFFFFF" />

                <rect
                  x="78"
                  y="118"
                  width="184"
                  height="28"
                  rx="7"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="90" y="129" width="74" height="6" rx="3" fill="#333333" />
                <rect x="224" y="125" width="26" height="14" rx="7" fill="#0064e0" />
                <circle cx="243" cy="132" r="4.5" fill="#FFFFFF" />

                <rect x="78" y="160" width="112" height="5" rx="2.5" fill="#94c3ff" />
                <rect x="78" y="171" width="76" height="5" rx="2.5" fill="#d6e5f3" />

                {/* Floating Data Protection Lock Card */}
                <g transform="rotate(4 300 132)">
                  <rect
                    x="238"
                    y="80"
                    width="124"
                    height="102"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  {/* Padlock Shackle & Body */}
                  <path
                    d="M289 116v-8a11 11 0 0 1 22 0v8"
                    stroke="#333333"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <rect
                    x="281"
                    y="116"
                    width="38"
                    height="30"
                    rx="6"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  <circle cx="300" cy="129" r="3" fill="#FFFFFF" />
                  <path
                    d="M300 132v5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <rect x="258" y="160" width="84" height="6" rx="3" fill="#333333" />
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

      {/* Clean Two-Column White Document Workspace */}
      <div className="w-full bg-white py-12 md:py-16 lg:py-20">
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Sticky Table of Contents */}
            <aside className="hidden lg:col-span-3 lg:block">
              <div className="sticky top-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#526477]">
                  On this page
                </p>
                <nav
                  aria-label="Privacy policy sections"
                  className="mt-3 flex flex-col gap-1"
                >
                  {tocItems.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium text-[#526477] transition-colors hover:bg-[#F7F9FC] hover:text-[#0064e0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                    >
                      <span className="text-xs font-semibold text-[#0064e0] tabular-nums">
                        {item.number}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </a>
                  ))}
                </nav>

                <div className="mt-6 border-t border-black/[0.08] pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#526477]">
                    Related
                  </p>
                  <Link
                    href="/terms-and-conditions"
                    className="mt-2.5 inline-flex items-center text-sm font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                  >
                    Terms &amp; conditions
                  </Link>
                </div>
              </div>
            </aside>

            {/* Right Clean Single-Column Privacy Text */}
            <article className="max-w-[780px] lg:col-span-9">
              <div className="divide-y divide-black/[0.08]">
                <section
                  id="information-we-collect"
                  className="scroll-mt-24 py-7 first:pt-0"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 01
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    1. Information We Collect
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    We collect information when you fill out forms on our
                    website, subscribe to our services, or contact us. This may
                    include your name, email address, phone number, and other
                    relevant details.
                  </p>
                </section>

                <section
                  id="how-we-use-your-information"
                  className="scroll-mt-24 py-7"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 02
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    2. How We Use Your Information
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    We use your information to:
                  </p>
                  <ul className="mt-3 space-y-2 text-sm leading-7 text-[#526477] sm:text-base">
                    {usagePurposes.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[#0064e0]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section
                  id="sharing-your-information"
                  className="scroll-mt-24 py-7"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 03
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    3. Sharing Your Information
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    We do not sell or share your personal information with third
                    parties, except when legally required or with service
                    providers who help us operate our business.
                  </p>
                </section>

                <section id="data-security" className="scroll-mt-24 py-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 04
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    4. Data Security
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    We implement industry-standard security measures to protect
                    your information from unauthorized access, alteration, or
                    disclosure.
                  </p>
                </section>

                <section id="your-rights" className="scroll-mt-24 py-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 05
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    5. Your Rights
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    You have the right to request access to, correction of, or
                    deletion of your personal information at any time. Contact
                    us at{" "}
                    <a
                      href="mailto:tclarin@visualsec.solutions"
                      className="font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                    >
                      tclarin@visualsec.solutions
                    </a>
                    .
                  </p>
                </section>

                <section
                  id="changes-to-this-policy"
                  className="scroll-mt-24 py-7 last:pb-0"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                    Section 06
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                    6. Changes to This Policy
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                    We may update this privacy policy from time to time. Any
                    changes will be posted on this page.
                  </p>
                </section>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* Clean Bottom Legal & Contact Band */}
      <section
        aria-labelledby="privacy-questions-heading"
        className="w-full bg-[#F7F9FC] py-12 md:py-14"
      >
        <div className="mx-auto flex w-full max-w-[1568px] flex-col justify-between gap-6 px-6 md:flex-row md:items-center lg:px-16">
          <div>
            <h2
              id="privacy-questions-heading"
              className="text-lg font-semibold leading-6 text-[#333333] sm:text-xl"
            >
              Have questions about how we handle your data?
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#526477]">
              Last updated: June 2025 &middot; Email us directly or reach out
              through our contact page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:shrink-0">
            <a
              href="mailto:tclarin@visualsec.solutions"
              className="inline-flex h-11 items-center justify-center rounded border border-[#333333]/25 bg-white px-5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
            >
              tclarin@visualsec.solutions
            </a>
            <Link
              href="/contact-us"
              className="inline-flex h-11 items-center justify-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
