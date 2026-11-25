export type BlogPost = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  image: string;
  imageAlt: string;
  imageFit: "contain" | "cover";
  relatedHref: string;
  relatedLabel: string;
};

// Adapted from https://visualsec.solutions/blog-home.html.
// The source provides short updates, without publication dates or full article links.
// Preserve them as updates; do not invent dates, reading times, or article bodies.
export const featuredBlog = {
  title: "Securing the Digital Frontier",
  summary: "VSSIT Solutions brings together network protection, automation, and monitoring to help ISPs and enterprises develop resilient infrastructure.",
};

export const blogPosts: readonly BlogPost[] = [
  {
    slug: "starstream-iptv-launch",
    title: "StarStream IPTV Launches Nationwide",
    category: "IPTV",
    summary: "StarStream IPTV deployments at Barbaza Coop and Jagna, Bohol bring channel overlays, playback resumption, and mobile and TV viewing to local streaming services.",
    image: "/images/products/starstream.jpg",
    imageAlt: "StarStream IPTV application illustrated on mobile and television screens",
    imageFit: "contain",
    relatedHref: "/products/starstream-iptv",
    relatedLabel: "Explore StarStream IPTV",
  },
  {
    slug: "jetson-ai-swarm",
    title: "Jetson-Powered AI Swarm Goes Live",
    category: "AI",
    summary: "Founder Tishri Clarin introduces Jetson-powered AI Swarm nodes for ISP assistance, network diagnostics, and customer responses.",
    image: "/images/products/ai-swarm.png",
    imageAlt: "AI Swarm illustration showing connected NVIDIA Jetson nodes",
    imageFit: "contain",
    relatedHref: "/products/ai-swarm",
    relatedLabel: "Explore AI Swarm",
  },
  {
    slug: "radiust-gcash-integration",
    title: "RadiusT Billing Now Integrated with GCash",
    category: "Billing",
    summary: "RadiusT connects QR payments through GCash and PayMongo with automated provisioning, allowing payment and Internet reconnection workflows to work together.",
    image: "/images/products/radiust.jpg",
    imageAlt: "RadiusT billing illustration with customer management and payment screens",
    imageFit: "contain",
    relatedHref: "/products/radiust",
    relatedLabel: "Explore RadiusT Billing",
  },
  {
    slug: "consulting-partnerships",
    title: "Consulting Partnerships Expand",
    category: "Networking",
    summary: "New ISP consulting partnerships focus on BGP routing, server tuning, and GPON expertise, extending technical guidance to rural providers and underserved communities.",
    image: "/images/technology-operations-hero.png",
    imageAlt: "Illustration of network technology operations",
    imageFit: "cover",
    relatedHref: "/services",
    relatedLabel: "Explore consultancy services",
  },
];
