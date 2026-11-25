import type { Metadata } from "next";
import Link from "../top-navigation-link";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore VSSIT Solutions consultancy for network design, GPON and DOCSIS, server optimization, and Jetson-powered AI solutions.",
};

// Service scope follows the existing homepage's Network Consultancy and AI Swarm summaries.
const services = [
  {
    title: "Network design & routing",
    icon: "diagram-3-fill",
    description: "Consultancy for routing design and BGP, tailored to the needs of Philippine ISPs. Discuss your network structure, connectivity requirements, and plans for growth.",
    topics: ["Routing design", "BGP", "ISP networks"],
  },
  {
    title: "Access network consultancy",
    icon: "hdd-network-fill",
    description: "Technical guidance for GPON and DOCSIS networks. Bring your access network requirements and operational challenges into a focused consultation.",
    topics: ["GPON", "DOCSIS", "Access networks"],
  },
  {
    title: "Server optimization",
    icon: "cpu-fill",
    description: "Consultancy focused on server optimization for your network environment. Discuss your current setup and performance goals to identify the right areas of focus.",
    topics: ["Server configuration", "Performance goals", "Optimization"],
  },
  {
    title: "AI solutions & consultancy",
    icon: "cpu-fill",
    description: "Explore NVIDIA Jetson-powered AI for customer support, network configuration assistance, and real-time monitoring through our AI Swarm solution.",
    topics: ["NVIDIA Jetson", "Customer support", "Network monitoring"],
  },
];

export default function ServicesPage() {
  return (
    <main className="flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-[1120px]">
        <header className="mx-auto mb-10 max-w-[760px] text-center sm:mb-14">
          <p data-motion="up" data-motion-hero data-stagger="0" className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3876a8]">Our services</p>
          <h1 data-motion="up" data-motion-hero data-stagger="1" className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.12] tracking-[-0.04em] text-[#00234b] [text-wrap:balance]">
            Expertise for your network.<br />
            <span className="text-[#3876a8]">Guidance for your next step.</span>
          </h1>
          <p data-motion="up" data-motion-hero data-stagger="2" className="mx-auto mt-5 max-w-[620px] text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
            From network design to AI-assisted operations, VSSIT Solutions offers technical consultancy shaped around your infrastructure and business needs.
          </p>
        </header>

        <section aria-label="Consultancy services" className="grid gap-5 sm:grid-cols-2 lg:gap-6">
          {services.map((service, index) => (
            <article key={service.title} data-motion="card" data-stagger={String(index % 2)} className="flex flex-col rounded-2xl border border-[#dfe7ef] bg-white/80 p-6 shadow-[0_6px_24px_-16px_rgba(0,35,75,0.18)] transition-[border-color,box-shadow] duration-300 hover:border-[#bdcfe1] hover:shadow-[0_14px_36px_-20px_rgba(0,35,75,0.28)] motion-reduce:transition-none sm:p-8">
              <span aria-hidden="true" className="mb-6 flex size-12 items-center justify-center rounded-xl bg-[#edf3fa] text-[#3876a8]">
                <span className="block size-6 bg-current" style={{ maskImage: `url(/icons/${service.icon}.svg)`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }} />
              </span>
              <h2 className="text-xl font-semibold leading-7 tracking-[-0.025em] text-[#00234b]">{service.title}</h2>
              <p className="mb-6 mt-3 text-base leading-8 text-[#526477]">{service.description}</p>
              <ul aria-label={`${service.title} focus areas`} className="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t border-[#e5ecf2] pt-5 text-sm leading-6 text-[#3876a8]">
                {service.topics.map(topic => <li key={topic}>{topic}</li>)}
              </ul>
            </article>
          ))}
        </section>

        <section aria-labelledby="consultation-heading" className="mt-12 grid gap-7 rounded-2xl border border-[#d6e2ee] bg-white/80 p-7 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12">
          <div className="max-w-[650px]">
            <h2 id="consultation-heading" className="text-2xl font-semibold leading-tight tracking-[-0.03em] text-[#00234b]">Let&apos;s discuss your project.</h2>
            <p className="mt-3 text-base leading-8 text-[#526477]">Tell us about your current setup, the challenge you want to solve, and your intended outcome. We can discuss the scope and requirements for a consultation.</p>
            <p className="mt-3 text-sm leading-7 text-[#526477]">Call +63 956 188 6605. Viber and SMS are also available.</p>
          </div>
          <a href="tel:+639561886605" className="inline-flex min-h-12 items-center justify-center justify-self-start rounded-lg bg-[#00234b] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] motion-reduce:transition-none">Request a Consultation<span className="sr-only"> by phone</span></a>
        </section>

        <p className="mt-8 text-center text-sm leading-7 text-[#526477]">
          Looking for a software solution?{" "}
          <Link href="/products" className="inline-flex min-h-11 items-center rounded-md font-semibold text-[#3876a8] underline decoration-[#bdcfe1] underline-offset-4 hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]">Explore our products</Link>
        </p>
      </div>
    </main>
  );
}
