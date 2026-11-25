import type { Metadata } from "next";
import Link from "../top-navigation-link";
import { FAQBrowser } from "./faq-browser";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about VSSIT Solutions products, network consultancy, licensing, and getting in touch.",
};

type Question = { question: string; answer: string; href?: string; label?: string };
type Section = { id: string; title: string; description: string; icon: string; questions: Question[] };

const sections: Section[] = [
  {
    id: "getting-started",
    title: "Getting started",
    description: "Start with your goals. We’ll help you work through the technical details.",
    icon: "M4 22V4m0 0h11l-2 4 2 4H4",
    questions: [
      { question: "How can VSSIT Solutions help my business?", answer: "We develop software and provide network consultancy for internet service providers, enterprises, and communities. Whether you need to manage subscriber billing, deliver IPTV, improve network performance, or explore AI for daily operations, our products and services give you a place to start." },
      { question: "How do I start a conversation about a project?", answer: "Send us a short message describing what you want to achieve and what is getting in the way. You can use our contact form or reach us by phone, Viber, or SMS at +63 956 188 6605. You do not need a complete technical specification to make an initial inquiry.", href: "/contact", label: "Send a project inquiry" },
      { question: "What should I include in my inquiry?", answer: "Tell us about your business, the equipment or software you currently use, and the problem you want to solve. If you know your expected number of users, preferred timeline, or required integrations, include those details too. This gives our team useful context for discussing the scope." },
    ],
  },
  {
    id: "products-and-services",
    title: "Products & services",
    description: "Understand your options before choosing a solution for your business.",
    icon: "M3 7.5 12 3l9 4.5-9 4.5-9-4.5Zm0 0v9l9 4.5 9-4.5v-9M12 12v9",
    questions: [
      { question: "Which solution fits what I’m trying to do?", answer: "Explore StarStream IPTV for mobile and TV viewing, and StarStream IPTV Server for IPTV infrastructure. RadiusT supports ISP billing and subscriber provisioning. AI Swarm focuses on AI-assisted support and network operations, while VisionDNS provides protective DNS filtering. Each product page explains its features in more detail.", href: "/products", label: "Compare our products" },
      { question: "Can you help with an existing network?", answer: "Our consultancy covers network design and routing, BGP, GPON and DOCSIS access networks, and server optimization. Describe your current environment and the issue you are facing—such as routing complexity or server performance—so we can discuss the relevant areas of work.", href: "/services", label: "Explore consultancy services" },
      { question: "Who is VisionDNS designed for?", answer: "VisionDNS is a turnkey protective DNS server for ISPs, LGUs, and enterprises. It combines DNS filtering with threat intelligence, DNSSEC support, and NTC-compliant logging, helping you add protection at the DNS layer of your network.", href: "/products/visiondns", label: "View VisionDNS" },
    ],
  },
  {
    id: "licensing-and-deployment",
    title: "Licensing & deployment",
    description: "Plan how a solution is licensed, delivered, and tailored to your setup.",
    icon: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4",
    questions: [
      { question: "How do I request pricing or licensing details?", answer: "Let us know which product interests you, how you intend to use it, and the scale of your deployment. Ask our team about pricing, license activation, and the terms for your setup before making a decision. If you are still comparing options, describe your requirements so we can discuss where to begin." },
      { question: "How is StarStream IPTV Server delivered?", answer: "StarStream IPTV Server is provided as a bootable server ISO with encrypted license validation and an integrated vCLI dashboard. The server OS is customizable and includes bonding support, giving your IPTV network a dedicated foundation.", href: "/products/starstream-server", label: "View StarStream IPTV Server" },
      { question: "Can a solution work with my branding or existing systems?", answer: "Customization depends on the product and the changes you need. For example, StarStream IPTV includes custom branding features. For other branding requests, integrations, or deployment requirements, share the systems involved and the outcome you want so our team can review feasibility and scope." },
    ],
  },
  {
    id: "support-and-contact",
    title: "Support & contact",
    description: "Find the quickest way to reach our team when you need a hand.",
    icon: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z",
    questions: [
      { question: "What is the best way to reach your team?", answer: "Use our contact form for detailed inquiries, or call us during business hours at +63 956 188 6605. Viber and SMS are also welcome on the same number if you prefer to chat.", href: "/contact", label: "Go to the contact page" },
      { question: "What happens after I send an inquiry?", answer: "Our team reviews the details you shared and follows up to continue the conversation. The more context you include about your goals, current setup, and timeline, the easier it is to point you toward the right product or service." },
    ],
  },
];

export default function FAQPage() {
  return (
    <main className="faq-page flex-1 px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-[1120px]">
        <header className="mx-auto mb-12 max-w-[720px] text-center sm:mb-16">
          <p data-motion="up" data-motion-hero data-stagger="0" className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-[#3876a8]">Frequently asked questions</p>
          <h1 data-motion="up" data-motion-hero data-stagger="1" className="text-[clamp(2.75rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.055em] text-[#00234b]">A little clarity.<br /><span className="text-[#3876a8]">Your next step.</span></h1>
          <p data-motion="up" data-motion-hero data-stagger="2" className="mx-auto mt-6 max-w-[560px] text-base leading-8 text-[#526477]">Get to know our solutions, learn how to get started, and find the right way to reach our team.</p>
        </header>

        <FAQBrowser sections={sections} />

        <aside aria-labelledby="faq-contact-heading" className="mx-auto mt-10 max-w-[820px] px-4 text-center sm:mt-12">
          <h2 id="faq-contact-heading" className="text-xl font-semibold tracking-[-0.025em] text-[#00234b]">Still have a question?</h2>
          <p className="mx-auto mt-2 max-w-[480px] text-base leading-7 text-[#526477]">Tell us what you need help with. We’ll help you find your next step.</p>
          <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-6">
            <Link href="/contact" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#00234b] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3876a8] motion-reduce:transition-none">Contact our team</Link>
            <a href="tel:+639561886605" className="inline-flex min-h-12 items-center rounded-sm text-sm font-semibold text-[#245e91] underline decoration-[#bdcfe1] underline-offset-4 hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3876a8]">Call +63 956-188-6605</a>
          </div>
        </aside>
      </div>
    </main>
  );
}
