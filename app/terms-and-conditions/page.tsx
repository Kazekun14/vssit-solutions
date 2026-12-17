import type { Metadata } from "next";
import Link from "../top-navigation-link";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description:
    "Terms and Conditions governing your use of VisualSec Solutions' services and website.",
};

const termsSections = [
  {
    id: "use-of-services",
    number: "01",
    shortTitle: "Use of Services",
    heading: "1. Use of Services",
    body: "You agree to use our services only for lawful purposes and in accordance with these terms. Unauthorized use, duplication, or distribution of our systems, software, or intellectual property is strictly prohibited.",
  },
  {
    id: "user-responsibilities",
    number: "02",
    shortTitle: "User Responsibilities",
    heading: "2. User Responsibilities",
    body: "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.",
  },
  {
    id: "intellectual-property",
    number: "03",
    shortTitle: "Intellectual Property",
    heading: "3. Intellectual Property",
    body: "All content, trademarks, and software on this site are the property of VisualSec Solutions or its licensors. Unauthorized use may result in legal action.",
  },
  {
    id: "payment-and-billing",
    number: "04",
    shortTitle: "Payment and Billing",
    heading: "4. Payment and Billing",
    body: "Services that require payment are billed on a monthly or annual basis as agreed upon. Non-payment may result in suspension or termination of services.",
  },
  {
    id: "limitation-of-liability",
    number: "05",
    shortTitle: "Limitation of Liability",
    heading: "5. Limitation of Liability",
    body: "VisualSec Solutions is not liable for any indirect, incidental, or consequential damages arising from the use or inability to use our services.",
  },
  {
    id: "termination",
    number: "06",
    shortTitle: "Termination",
    heading: "6. Termination",
    body: "We reserve the right to terminate or suspend your access to our services at our discretion, without prior notice, for conduct that we believe violates these terms.",
  },
  {
    id: "changes-to-terms",
    number: "07",
    shortTitle: "Changes to Terms",
    heading: "7. Changes to Terms",
    body: "We may update these terms from time to time. Continued use of our services after changes indicates your acceptance of the new terms.",
  },
] as const;

export default function TermsPage() {
  return (
    <main className="flex-1 bg-white">
      {/* Clean #EEF4FC Editorial Header Band */}
      <header
        aria-labelledby="terms-hero-heading"
        className="relative w-full overflow-hidden bg-[#EEF4FC] pb-12 pt-12 md:pb-14 md:pt-16"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Legal Heading, Intro & Last Updated */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Legal
              </p>
              <h1
                id="terms-hero-heading"
                className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[36px] sm:leading-[46px] lg:text-[42px] lg:leading-[52px]"
              >
                Terms &amp; Conditions
              </h1>
              <p className="mt-3.5 max-w-[620px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                These terms and conditions govern your use of VisualSec
                Solutions&rsquo; services and website. By accessing or using our
                website or services, you agree to be bound by these terms.
              </p>

              <p className="mt-6 inline-flex w-fit items-center gap-2 rounded border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#526477]">
                <span className="font-semibold text-[#333333]">
                  Last updated:
                </span>
                <span>June 2025</span>
              </p>
            </div>

            {/* Right: Editorial Outlined Flat Vector Legal & Compliance Illustration */}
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

                {/* Main Legal Agreement Document Card */}
                <rect
                  x="64"
                  y="36"
                  width="212"
                  height="156"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="64"
                  y1="62"
                  x2="276"
                  y2="62"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="80" cy="49" r="3" fill="#0064e0" />
                <circle cx="91" cy="49" r="3" fill="#94c3ff" />
                <circle
                  cx="102"
                  cy="49"
                  r="3"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Document Clauses & Checkmarks */}
                <rect x="82" y="78" width="124" height="7" rx="3.5" fill="#333333" />
                <rect x="82" y="94" width="166" height="5" rx="2.5" fill="#94c3ff" />
                <rect x="82" y="106" width="142" height="5" rx="2.5" fill="#d6e5f3" />
                <rect x="82" y="124" width="156" height="5" rx="2.5" fill="#94c3ff" />
                <rect x="82" y="136" width="118" height="5" rx="2.5" fill="#d6e5f3" />

                {/* Signature / Approval Line */}
                <line
                  x1="82"
                  y1="168"
                  x2="176"
                  y2="168"
                  stroke="#333333"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M90 163c8-8 16 4 24-3 7-6 14 2 22-2"
                  stroke="#0064e0"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Floating Verified Compliance Shield Card */}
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
                  <path
                    d="M300 96 L278 104 V119 C278 133 287 143 300 148 C313 143 322 133 322 119 V104 L300 96 Z"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m292 121 5.5 5.5 11-11.5"
                    stroke="#FFFFFF"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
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
                  aria-label="Terms sections"
                  className="mt-3 flex flex-col gap-1"
                >
                  {termsSections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium text-[#526477] transition-colors hover:bg-[#F7F9FC] hover:text-[#0064e0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                    >
                      <span className="text-xs font-semibold text-[#0064e0] tabular-nums">
                        {section.number}
                      </span>
                      <span className="truncate">{section.shortTitle}</span>
                    </a>
                  ))}
                </nav>

                <div className="mt-6 border-t border-black/[0.08] pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#526477]">
                    Related
                  </p>
                  <Link
                    href="/privacy-policy"
                    className="mt-2.5 inline-flex items-center text-sm font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                  >
                    Privacy policy
                  </Link>
                </div>
              </div>
            </aside>

            {/* Right Clean Single-Column Legal Text */}
            <article className="max-w-[780px] lg:col-span-9">
              <div className="divide-y divide-black/[0.08]">
                {termsSections.map((section) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 py-7 first:pt-0 last:pb-0"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                      Section {section.number}
                    </p>
                    <h2 className="mt-1.5 text-xl font-semibold leading-7 tracking-[-0.015em] text-[#333333] sm:text-[22px]">
                      {section.heading}
                    </h2>
                    <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
                      {section.body}
                    </p>
                  </section>
                ))}
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* Clean Bottom Legal & Contact Band */}
      <section
        aria-labelledby="terms-questions-heading"
        className="w-full bg-[#F7F9FC] py-12 md:py-14"
      >
        <div className="mx-auto flex w-full max-w-[1568px] flex-col justify-between gap-6 px-6 md:flex-row md:items-center lg:px-16">
          <div>
            <h2
              id="terms-questions-heading"
              className="text-lg font-semibold leading-6 text-[#333333] sm:text-xl"
            >
              Need clarification on licensing or service terms?
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#526477]">
              Last updated: June 2025 &middot; Review our privacy practices or
              get in touch with our team directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:shrink-0">
            <Link
              href="/privacy-policy"
              className="inline-flex h-11 items-center justify-center rounded border border-[#333333]/25 bg-white px-5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
            >
              Privacy policy
            </Link>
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
