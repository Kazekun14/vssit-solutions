import type { Metadata } from "next";
import { FAQsBrowser, type FAQItem } from "./faqs-browser";

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Answers to common questions about VisualSec products, network consultancy, licensing, and getting in touch.",
};

const categories = [
  "Getting started",
  "Products & services",
  "Licensing & deployment",
  "Support & contact",
] as const;

const faqItems: readonly FAQItem[] = [
  {
    id: "help-business",
    category: "Getting started",
    question: "How can VisualSec help my business?",
    answer:
      "We develop software and provide network consultancy for internet service providers, enterprises, and communities. Whether you need to manage subscriber billing, deliver IPTV, improve network performance, or explore AI for daily operations, our products and services give you a place to start.",
  },
  {
    id: "start-project",
    category: "Getting started",
    question: "How do I start a conversation about a project?",
    answer:
      "Send us a short message describing what you want to achieve and what is getting in the way. You can use our contact form or reach us by phone, Viber, or SMS at +63 956 188 6605. You do not need a complete technical specification to make an initial inquiry.",
    href: "/contact-us",
    label: "Send a project inquiry",
  },
  {
    id: "inquiry-details",
    category: "Getting started",
    question: "What should I include in my inquiry?",
    answer:
      "Tell us about your business, the equipment or software you currently use, and the problem you want to solve. If you know your expected number of users, preferred timeline, or required integrations, include those details too. This gives our team useful context for discussing the scope.",
  },
  {
    id: "choose-solution",
    category: "Products & services",
    question: "Which solution fits what I’m trying to do?",
    answer:
      "Explore StarStream IPTV for mobile and TV viewing, and StarStream IPTV Server for IPTV infrastructure. RadiusT supports ISP billing and subscriber provisioning. AI Swarm focuses on AI-assisted support and network operations, while VisionDNS provides protective DNS filtering. Each product page explains its features in more detail.",
    href: "/products",
    label: "Compare our products",
  },
  {
    id: "existing-network",
    category: "Products & services",
    question: "Can you help with an existing network?",
    answer:
      "Our consultancy covers network design and routing, BGP, GPON and DOCSIS access networks, and server optimization. Describe your current environment and the issue you are facing—such as routing complexity or server performance—so we can discuss the relevant areas of work.",
    href: "/services",
    label: "Explore consultancy services",
  },
  {
    id: "visiondns-audience",
    category: "Products & services",
    question: "Who is VisionDNS designed for?",
    answer:
      "VisionDNS is a turnkey protective DNS server for ISPs, LGUs, and enterprises. It combines DNS filtering with threat intelligence, DNSSEC support, and NTC-compliant logging, helping you add protection at the DNS layer of your network.",
    href: "/products?app=visiondns",
    label: "View VisionDNS",
  },
  {
    id: "pricing-licensing",
    category: "Licensing & deployment",
    question: "How do I request pricing or licensing details?",
    answer:
      "Let us know which product interests you, how you intend to use it, and the scale of your deployment. Ask our team about pricing, license activation, and the terms for your setup before making a decision. If you are still comparing options, describe your requirements so we can discuss where to begin.",
  },
  {
    id: "starstream-delivery",
    category: "Licensing & deployment",
    question: "How is StarStream IPTV Server delivered?",
    answer:
      "StarStream IPTV Server is provided as a bootable server ISO with encrypted license validation and an integrated vCLI dashboard. The server OS is customizable and includes bonding support, giving your IPTV network a dedicated foundation.",
    href: "/products?app=starstream-server",
    label: "View StarStream IPTV Server",
  },
  {
    id: "branding-customization",
    category: "Licensing & deployment",
    question: "Can a solution work with my branding or existing systems?",
    answer:
      "Customization depends on the product and the changes you need. For example, StarStream IPTV includes custom branding features. For other branding requests, integrations, or deployment requirements, share the systems involved and the outcome you want so our team can review feasibility and scope.",
  },
  {
    id: "reach-team",
    category: "Support & contact",
    question: "What is the best way to reach your team?",
    answer:
      "Use our contact form for detailed inquiries, or call us during business hours at +63 956 188 6605. Viber and SMS are also welcome on the same number if you prefer to chat.",
    href: "/contact-us",
    label: "Go to the contact page",
  },
  {
    id: "after-inquiry",
    category: "Support & contact",
    question: "What happens after I send an inquiry?",
    answer:
      "Our team reviews the details you shared and follows up to continue the conversation. The more context you include about your goals, current setup, and timeline, the easier it is to point you toward the right product or service.",
  },
];

export default function FAQsPage() {
  return (
    <main className="faq-page flex-1 bg-white">
      <FAQsBrowser items={faqItems} categories={categories} />
    </main>
  );
}
