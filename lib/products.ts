export type Product = {
  slug: string;
  name: string;
  category: string;
  subtitle: string;
  image: string;
  description: string;
  features: readonly string[];
  cta: string;
  licensing: {
    heading: string;
    description: string;
    actionLabel: string;
  };
};

const softwareLicensing = {
  heading: "Software licensing",
  description: "Use an authorized software license for your business deployment. Contact VSSIT Solutions to discuss licensing options, license key activation, and the terms that apply to your setup.",
  actionLabel: "Discuss licensing",
};

// Content sources: existing app/products/page.tsx descriptions and app/page.tsx
// product summaries. Features are limited to those documented in this project.
// Add a record here to create both its catalog card and detail route.
export const products: readonly Product[] = [
  {
    slug: "starstream-iptv",
    licensing: softwareLicensing,
    category: "IPTV application",
    subtitle: "Your viewing experience. Your brand.",
    features: ["Mobile and TV platforms","Custom branding","Channel overlays","User profiles","Real-time analytics"],
    cta: "Inquire About Solution",
    name: "StarStream IPTV",
    image: "starstream.jpg",
    description: "A modern IPTV solution for mobile and TV, supporting branding, channel overlays, and real-time analytics.",
  },
  {
    slug: "starstream-server",
    licensing: softwareLicensing,
    category: "IPTV infrastructure",
    subtitle: "A dedicated foundation for your IPTV network.",
    features: ["Bootable server ISO","Encrypted license validation","Integrated vCLI dashboard","Customizable server OS","Bonding support"],
    cta: "Inquire About Solution",
    name: "StarStream IPTV Server",
    image: "starstream-server.png",
    description: "A secure and customizable IPTV server OS built as a bootable ISO with encrypted license validation and integrated vCLI dashboard.",
  },
  {
    slug: "radiust",
    licensing: softwareLicensing,
    category: "ISP operations",
    subtitle: "Connect provisioning, billing, and payments.",
    features: ["Customer bandwidth provisioning","Job-order management","Automatic disconnection and reconnection","Online payment API integration","QR code payments"],
    cta: "Inquire About Solution",
    name: "RadiusT Billing System",
    image: "radiust.jpg",
    description: "Job-order system for ISPs to provision customer Internet bandwidth, automate disconnection and reconnection, with integrated online payment API.",
  },
  {
    slug: "ai-swarm",
    licensing: {
      heading: "Plan your deployment",
      description: "Discuss your AI Swarm requirements with VSSIT Solutions. Our team can help clarify the consultancy scope, deployment needs, and any software licensing terms for your solution.",
      actionLabel: "Discuss your requirements",
    },
    category: "AI & consultancy",
    subtitle: "AI assistance for everyday network operations.",
    features: ["AI-assisted customer support","Network configuration assistance","Real-time network monitoring","NVIDIA Jetson nodes","AI consultancy"],
    cta: "Inquire About Solution",
    name: "AI Swarm + Consultancy",
    image: "ai-swarm.png",
    description: "AI Swarm consulting for customer support, network configuration, and real-time monitoring powered by NVIDIA Jetson nodes.",
  },
  {
    slug: "visiondns",
    licensing: softwareLicensing,
    category: "Network protection",
    subtitle: "Bring protection to the DNS layer.",
    features: ["Protective DNS filtering","Threat intelligence integration","DNSSEC support","DNS activity logging","Designed for ISPs, LGUs, and enterprises"],
    cta: "Request Consultation",
    name: "VisionDNS – Protective DNS Server",
    image: "visiondns.png",
    description: "A turnkey, secure DNS solution with advanced filtering, threat intelligence, DNSSEC, and NTC-compliant logging. Designed for ISPs, LGUs, and enterprises.",
  },
];

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}
