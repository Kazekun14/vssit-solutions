export const BLOG_CATEGORIES = [
  "All Articles",
  "Company News",
  "Product Updates",
  "Technology Insights",
  "Network Infrastructure",
  "People & Culture",
  "Newsletters",
] as const;

export type BlogFilterCategory = (typeof BLOG_CATEGORIES)[number];

export type ArticleCategory =
  | "Company News"
  | "Product Updates"
  | "Technology Insights"
  | "Network Infrastructure"
  | "People & Culture";

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  /** Display label shown on the card/detail header (e.g. "News" for the featured article). */
  displayCategory: string;
  /** Normalized category used for filtering. */
  category: ArticleCategory;
  description: string;
  /** Supplied article paragraphs — never fabricated beyond verified source content. */
  body: readonly string[];
  image: string;
  imageAlt: string;
  imageFit: "cover" | "contain";
  keywords: readonly string[];
  featured?: boolean;
  /** Optional verified metadata — omitted when not provided. */
  publishedAt: string;
  readTime?: string;
  author: string;
  authorPosition: string;
  authorCompany: string;
  newsletterIssue?: string;
  newsletterPdfUrl?: string;
  relatedProductHref?: string;
  relatedProductLabel?: string;
}

export interface NewsletterIssue {
  id: string;
  issueNumber: string;
  date: string;
  title: string;
  subtitle: string;
  pages: number;
  pdfUrl: string;
  downloadFilename: string;
  topics: readonly { number: string; label: string; slug: string }[];
}

export const NEWSLETTER_ISSUES: readonly NewsletterIssue[] = [
  {
    id: "issue-001",
    issueNumber: "Issue 001",
    date: "September 2026",
    title: "Building Networks. Building Systems. Building People.",
    subtitle:
      "Our inaugural newsletter looks at the technologies, projects, and people shaping the next chapter of VSS-IT — from ISP infrastructure and software platforms to AI, cybersecurity, employee welfare, and a healthier company culture.",
    pages: 6,
    pdfUrl: "/newsletters/vssit-newsletter-issue-001.pdf",
    downloadFilename: "VSS-IT-Newsletter-Issue-001-September-2026.pdf",
    topics: [
      {
        number: "01",
        label: "Technology Platforms",
        slug: "from-infrastructure-to-platforms",
      },
      {
        number: "02",
        label: "Network Engineering",
        slug: "built-in-the-field-not-only-in-the-lab",
      },
      {
        number: "03",
        label: "AI + Security",
        slug: "ai-should-expand-human-capability",
      },
      {
        number: "04",
        label: "People + Wellness",
        slug: "building-a-stronger-company-supporting-people",
      },
    ],
  },
];

export const blogHeroContent = {
  label: "OUR BLOG",
  heading: "Company Blog",
  description:
    "Explore the latest company news, technology insights, product innovations, engineering developments, and stories from the people behind VisualSec.",
} as const;

export const featuredArticle: BlogArticle = {
  id: "securing-the-digital-frontier",
  slug: "securing-the-digital-frontier",
  title: "Securing the Digital Frontier",
  displayCategory: "News",
  category: "Company News",
  description:
    "At Visual Security Systems, we are redefining how ISPs and enterprises protect, automate, and scale their networks. From intelligent monitoring to real-time data orchestration, our solutions are built for resilience and performance.",
  body: [
    "At Visual Security Systems, we are redefining how ISPs and enterprises protect, automate, and scale their networks. From intelligent monitoring to real-time data orchestration, our solutions are built for resilience and performance.",
  ],
  image: "/images/technology-operations-hero.png",
  imageAlt: "VisualSec network operations and digital infrastructure illustration",
  imageFit: "cover",
  keywords: [
    "news",
    "company news",
    "isp",
    "enterprise",
    "security",
    "automation",
    "monitoring",
    "orchestration",
    "resilience",
  ],
  featured: true,
  publishedAt: "June 15, 2025",
  readTime: "4 min read",
  author: "Tishri Clarin",
  authorPosition: "Founder & Principal Network Architect",
  authorCompany: "VisualSec",
  relatedProductHref: "/products",
  relatedProductLabel: "Explore VisualSec Products",
};

export const regularArticles: readonly BlogArticle[] = [
  {
    id: "from-infrastructure-to-platforms",
    slug: "from-infrastructure-to-platforms",
    title: "From Infrastructure to Platforms",
    displayCategory: "Product Updates",
    category: "Product Updates",
    description:
      "Our current work spans telecommunications, software, streaming, analytics, and operational automation — all built around problems we encounter in real deployments, including SystemT, RadiusT, StarStream, and Network Analytics.",
    body: [
      "Our current work spans telecommunications, software, streaming, analytics, and operational automation — all built around problems we encounter in real deployments.",
      "SystemT is an integrated operations and business platform designed around real service-company workflows: customers, subscriptions, inventory, job orders, billing, payments, access control, and reporting. The goal is one understandable source of truth rather than disconnected systems.",
      "RadiusT is a modern subscriber authentication and provisioning platform for ISP operations, bringing together PPPoE and DHCP authentication, profiles, packages, usage, network attributes, and subscriber infrastructure information.",
      "StarStream represents our continuing IPTV engineering initiative for live television delivery across Linux media servers, HLS distribution, Android TV and mobile clients, channel automation, and operator-controlled infrastructure.",
      "Our Network Analytics initiative, built with Go and PostgreSQL, focuses on NetFlow/IPFIX, traffic utilization by ASN, BGP context, and RPKI route-origin status — intended to help operators understand traffic, routing, and capacity more clearly.",
      "One principle guides every project we build: simple enough to understand, powerful enough to operate.",
    ],
    image: "/images/products/radiust.jpg",
    imageAlt: "VisualSec technology platforms including SystemT, RadiusT, StarStream, and Network Analytics",
    imageFit: "contain",
    publishedAt: "September 2026",
    readTime: "4 min read",
    author: "VisualSec Product Team",
    authorPosition: "Platform Engineering",
    authorCompany: "VisualSec",
    newsletterIssue: "Issue 001",
    newsletterPdfUrl: "/newsletters/vssit-newsletter-issue-001.pdf",
    keywords: [
      "systemt",
      "radiust",
      "starstream",
      "network analytics",
      "netflow",
      "ipfix",
      "go",
      "postgresql",
      "newsletter",
      "issue 001",
    ],
    relatedProductHref: "/products",
    relatedProductLabel: "Explore VisualSec Products",
  },
  {
    id: "built-in-the-field-not-only-in-the-lab",
    slug: "built-in-the-field-not-only-in-the-lab",
    title: "Built in the Field, Not Only in the Lab",
    displayCategory: "Network Engineering",
    category: "Network Infrastructure",
    description:
      "VSS-IT continues to support real networks while turning recurring operational problems into reusable engineering tools across GPON/OLT visibility, BGP routing, and Debian Linux automation.",
    body: [
      "VSS-IT continues to support real networks while turning recurring operational problems into reusable engineering tools.",
      "For GPON and OLT visibility, we are developing optical monitoring workflows that combine OLT data with subscriber information so engineers can identify weak optical levels, affected PONs, ONU serials, temperatures, and customer context faster.",
      "Our routing, traffic engineering, and BGP work spans MikroTik, Huawei, Cisco, Juniper, and ZTE environments, with continuing focus on BGP, OSPF, failover, QoS, traffic visibility, RPKI, and operationally safe configurations.",
      "Debian-based Linux systems, APIs, databases, scripts, and service automation remain a major part of our work. The objective is dependable infrastructure that staff can inspect, troubleshoot, and maintain without unnecessary complexity.",
      "Across The Service Path, our engineering work connects five layers: 01 Access (ONU / OLT / PON), 02 Auth (RADIUS / DHCP / PPPoE), 03 Core (Routing / BGP / OSPF), 04 Apps (Billing / IPTV / APIs), and 05 Insight (Flow / RPKI / Monitoring).",
      "Some of the most important work never becomes a product announcement. It is the configuration correction, fiber diagnosis, routing change, security hardening, or late-night troubleshooting that keeps a customer operational. That remains the foundation of VSS-IT.",
    ],
    image: "/images/blog/network-consultancy.jpg",
    imageAlt: "Field network engineering covering GPON, BGP, and ISP infrastructure",
    imageFit: "cover",
    publishedAt: "September 2026",
    readTime: "5 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    newsletterIssue: "Issue 001",
    newsletterPdfUrl: "/newsletters/vssit-newsletter-issue-001.pdf",
    keywords: [
      "gpon",
      "olt",
      "bgp",
      "ospf",
      "mikrotik",
      "huawei",
      "cisco",
      "juniper",
      "zte",
      "linux",
      "debian",
      "newsletter",
      "issue 001",
    ],
    relatedProductHref: "/services#network-infrastructure",
    relatedProductLabel: "Explore Network Services",
  },
  {
    id: "ai-should-expand-human-capability",
    slug: "ai-should-expand-human-capability",
    title: "AI Should Expand Human Capability",
    displayCategory: "AI + Security",
    category: "Technology Insights",
    description:
      "Exploring AgentT multi-agent orchestration, an identity security control plane, and the six engineering rules that keep VisualSec automation understandable and maintainable by humans.",
    body: [
      "We are exploring AI and identity security with the same engineering rule we apply elsewhere: automation should make systems easier to understand and control, not harder.",
      "Our AgentT initiative explores coordinated multi-agent AI assistance for development, support, planning, documentation, and analysis — while keeping human approval and maintainable systems at the center.",
      "On the security front, modern accounts are connected through sessions, passkeys, devices, and identity providers. Through our Identity Security Control Plane research, we are examining how coordinated revocation and containment could help organizations respond to a serious account compromise across multiple services.",
      "Our development philosophy favors simple, readable systems: stored procedures where business logic belongs, lightweight APIs, explicit data models, secure defaults, and infrastructure that can be inspected by the people who operate it.",
      "Six VSS-IT Engineering Rules anchor every system we build: (01) solve the real operational problem, (02) keep one source of truth, (03) automate without hiding complexity, (04) secure the interfaces and the data, (05) make failure visible and recoverable, and (06) leave the system maintainable by humans.",
      "AI should help people understand systems — not make systems impossible for humans to understand.",
    ],
    image: "/images/blog/ai-swarm-deployment.png",
    imageAlt: "VisualSec AgentT multi-agent orchestration and identity security research",
    imageFit: "cover",
    publishedAt: "September 2026",
    readTime: "5 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    newsletterIssue: "Issue 001",
    newsletterPdfUrl: "/newsletters/vssit-newsletter-issue-001.pdf",
    keywords: [
      "agentt",
      "multi-agent",
      "ai",
      "identity security",
      "passkeys",
      "engineering rules",
      "automation",
      "newsletter",
      "issue 001",
    ],
    relatedProductHref: "/products?app=ai-swarm",
    relatedProductLabel: "Explore AI Swarm",
  },
  {
    id: "building-a-stronger-company-supporting-people",
    slug: "building-a-stronger-company-supporting-people",
    title: "Building a Stronger Company Means Supporting the People Inside It",
    displayCategory: "People & Culture",
    category: "People & Culture",
    description:
      "VSS-IT is expanding its attention beyond projects and client work to employee welfare, statutory benefits including SSS and PhilHealth, physical activity, and our Sunday Pickleball community series.",
    body: [
      "VSS-IT is expanding its attention beyond projects and client work to employee welfare, statutory benefits, physical activity, and a healthier long-term workplace.",
      "We are actively working on formalizing employee benefits and statutory coverage. This is an implementation initiative in progress — incorporating SSS social security coverage and employer compliance, formalizing PhilHealth health-insurance coverage and supporting payroll processes, and adding other applicable statutory and company benefit programs as the process is completed.",
      "Alongside workplace benefits, employees and friends are invited to our VSS-IT Sunday Pickleball series beginning September 26, 2026. Designed to encourage exercise, teamwork, and friendly competition outside the normal work environment, the series runs on Sundays with a ₱5,000 monthly prize pool.",
      "VSS-IT continues to evolve, but the principles remain consistent: solve real problems, protect the data, understand the infrastructure, keep learning, and take care of the people doing the work.",
    ],
    image: "/images/about/team.jpg",
    imageAlt: "VisualSec team culture, employee benefits, and wellness initiatives",
    imageFit: "cover",
    publishedAt: "September 2026",
    readTime: "4 min read",
    author: "VisualSec People & Operations",
    authorPosition: "People & Culture",
    authorCompany: "VisualSec",
    newsletterIssue: "Issue 001",
    newsletterPdfUrl: "/newsletters/vssit-newsletter-issue-001.pdf",
    keywords: [
      "people",
      "culture",
      "employee benefits",
      "sss",
      "philhealth",
      "pickleball",
      "wellness",
      "newsletter",
      "issue 001",
    ],
    relatedProductHref: "/about-us",
    relatedProductLabel: "Learn More About VisualSec",
  },
  {
    id: "starstream-iptv-launches-nationwide",
    slug: "starstream-iptv-launches-nationwide",
    title: "StarStream IPTV Launches Nationwide",
    displayCategory: "Product Updates",
    category: "Product Updates",
    description:
      "VSS-IT Solutions successfully deployed its StarStream IPTV system in Barbaza Coop and Jagna Bohol. With features like channel overlays, resume playback, and full mobile-TV support, the platform delivers high-performance digital streaming across the Philippines.",
    body: [
      "VSS-IT Solutions successfully deployed its StarStream IPTV system in Barbaza Coop and Jagna Bohol. With features like channel overlays, resume playback, and full mobile-TV support, the platform delivers high-performance digital streaming across the Philippines.",
    ],
    image: "/images/products/starstream.jpg",
    imageAlt: "StarStream IPTV application displayed on mobile and television screens",
    imageFit: "contain",
    keywords: [
      "starstream",
      "iptv",
      "barbaza coop",
      "jagna bohol",
      "channel overlays",
      "streaming",
      "mobile",
      "tv",
    ],
    publishedAt: "June 4, 2025",
    readTime: "4 min read",
    author: "VisualSec Broadcasting Team",
    authorPosition: "IPTV Systems Engineering",
    authorCompany: "VisualSec",
    relatedProductHref: "/products?app=starstream-iptv",
    relatedProductLabel: "Explore StarStream IPTV",
  },
  {
    id: "jetson-powered-ai-swarm-goes-live",
    slug: "jetson-powered-ai-swarm-goes-live",
    title: "Jetson-Powered AI Swarm Goes Live",
    displayCategory: "Technology Insights",
    category: "Technology Insights",
    description:
      "Founder Tishri Clarin unveils the AI Swarm project: real-time consultants powered by Jetson nodes. These nodes act as digital clones providing ISP support, network diagnostics, and client response with accuracy and speed.",
    body: [
      "Founder Tishri Clarin unveils the AI Swarm project: real-time consultants powered by Jetson nodes. These nodes act as digital clones providing ISP support, network diagnostics, and client response with accuracy and speed.",
    ],
    image: "/images/products/ai-swarm.png",
    imageAlt: "Jetson-powered AI Swarm network nodes illustration",
    imageFit: "contain",
    keywords: [
      "ai swarm",
      "jetson",
      "nvidia",
      "tishri clarin",
      "isp support",
      "network diagnostics",
      "ai",
    ],
    publishedAt: "May 28, 2025",
    readTime: "5 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    relatedProductHref: "/products?app=ai-swarm",
    relatedProductLabel: "Explore AI Swarm + Consultancy",
  },
  {
    id: "radiust-billing-integrated-with-gcash",
    slug: "radiust-billing-integrated-with-gcash",
    title: "RadiusT Billing Now Integrated with GCash",
    displayCategory: "Product Updates",
    category: "Product Updates",
    description:
      "RadiusT Billing system now supports QR code payments via GCash and PayMongo. Customers can instantly reconnect internet services through automated online payment and provisioning.",
    body: [
      "RadiusT Billing system now supports QR code payments via GCash and PayMongo. Customers can instantly reconnect internet services through automated online payment and provisioning.",
    ],
    image: "/images/products/radiust.jpg",
    imageAlt: "RadiusT Billing system interface with customer management and payment workflow",
    imageFit: "contain",
    keywords: [
      "radiust",
      "billing",
      "gcash",
      "paymongo",
      "qr code",
      "payments",
      "provisioning",
      "isp",
    ],
    publishedAt: "May 20, 2025",
    readTime: "4 min read",
    author: "VisualSec Product Team",
    authorPosition: "Software Engineering",
    authorCompany: "VisualSec",
    relatedProductHref: "/products?app=radiust",
    relatedProductLabel: "Explore RadiusT Billing System",
  },
  {
    id: "consulting-partnerships-expand",
    slug: "consulting-partnerships-expand",
    title: "Consulting Partnerships Expand",
    displayCategory: "Network Infrastructure",
    category: "Network Infrastructure",
    description:
      "Tishri Clarin signs multiple ISP consulting deals, providing BGP routing, server tuning, and GPON expertise to rural providers. VSS-IT continues to uplift network standards in underserved regions.",
    body: [
      "Tishri Clarin signs multiple ISP consulting deals, providing BGP routing, server tuning, and GPON expertise to rural providers. VSS-IT continues to uplift network standards in underserved regions.",
    ],
    image: "/images/blog/network-consultancy.jpg",
    imageAlt: "Network infrastructure and ISP consulting operations",
    imageFit: "cover",
    keywords: [
      "consulting",
      "partnerships",
      "bgp",
      "routing",
      "server tuning",
      "gpon",
      "isp",
      "tishri clarin",
    ],
    publishedAt: "May 14, 2025",
    readTime: "4 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    relatedProductHref: "/services",
    relatedProductLabel: "Explore Consultancy Services",
  },
  {
    id: "mikrotik-dhcp-pppoe-bullet-config",
    slug: "mikrotik-dhcp-pppoe-bullet-config",
    title: "MikroTik DHCP + PPPoE Bullet Config",
    displayCategory: "Networking",
    category: "Network Infrastructure",
    description:
      "A deep dive into MikroTik's DHCP and PPPoE setup using bullet queue configurations for ISP-grade control.",
    body: [
      "As Philippine ISPs scale from dozens to thousands of active subscribers, ad-hoc simple queues and inconsistent IP pools quickly create CPU bottlenecks and unpredictable throughput. Pairing clean DHCP and PPPoE subscriber profiles with disciplined queue shaping establishes a predictable foundation for growth.",
      "A bullet-style queue configuration focuses on keeping traffic classification minimal, transparent, and fast to evaluate on RouterOS hardware—minimizing packet processing overhead during evening peak hours.",
      "Whether deploying PPPoE for routed subscriber sessions or DHCP with option-based identification on managed access ports, consistency across profiles makes automated provisioning and billing integration straightforward.",
      "The strongest router configuration is one that any engineer on your team can inspect and troubleshoot under pressure. Documenting address pools, PPPoE service names, and queue hierarchy ensures fast recovery and safe upgrades.",
    ],
    image: "/images/blog/mikrotik-configuration-1.png",
    imageAlt: "MikroTik DHCP and PPPoE bullet queue configuration",
    imageFit: "cover",
    publishedAt: "June 12, 2025",
    readTime: "6 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    keywords: [
      "mikrotik",
      "dhcp",
      "pppoe",
      "bullet config",
      "routeros",
      "queues",
      "networking",
      "isp",
    ],
    relatedProductHref: "/services",
    relatedProductLabel: "Explore Network Consultancy",
  },
  {
    id: "securing-your-gpon-network",
    slug: "securing-your-gpon-network",
    title: "Securing Your GPON Network",
    displayCategory: "Security",
    category: "Network Infrastructure",
    description:
      "We explore real attacks on GPON IPTV VLANs and how to isolate multicast floods with VLAN and IGMP Snooping rules.",
    body: [
      "GPON access networks share downstream optical bandwidth across multiple ONUs on each PON port. When IPTV delivery shares an improperly isolated broadcast domain—or when IGMP controls are misconfigured—malformed join requests or unthrottled multicast streams can flood downstream links.",
      "The impact is immediately visible to subscribers: video stuttering, packet loss on Internet sessions, and elevated OLT/ONU control-plane load.",
      "Effective GPON protection combines clean Layer 2 segmentation at the OLT with strict multicast forwarding rules across aggregation switches, separating subscriber Internet, IPTV multicast, and management into distinct VLANs with IGMP Snooping enabled.",
      "Access-layer hardening works best alongside DNS-layer protection and continuous monitoring. Combining clean GPON VLAN architecture with protective DNS filtering and OLT visibility helps ISPs detect anomalies early and protect service reliability.",
    ],
    image: "/images/blog/gpon-security.png",
    imageAlt: "Securing GPON IPTV VLANs and multicast traffic",
    imageFit: "cover",
    publishedAt: "June 10, 2025",
    readTime: "8 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    keywords: [
      "gpon",
      "security",
      "iptv",
      "vlan",
      "igmp snooping",
      "multicast",
      "olt",
      "isp",
    ],
    relatedProductHref: "/products?app=visiondns",
    relatedProductLabel: "Explore VisionDNS",
  },
  {
    id: "deploying-ai-swarm-in-remote-isps",
    slug: "deploying-ai-swarm-in-remote-isps",
    title: "Deploying AI Swarm in Remote ISPs",
    displayCategory: "AI",
    category: "Technology Insights",
    description:
      "How Jetson-powered AI nodes can handle customer support, ticketing, and diagnostics autonomously for rural ISPs.",
    body: [
      "Regional ISPs often operate lean technical teams responsible for fiber maintenance, core routing, billing inquiries, and round-the-clock subscriber support simultaneously. During weather events or fiber cuts, repetitive status inquiries can overwhelm support channels just when engineers need focus most.",
      "AI Swarm is designed around compact NVIDIA Jetson nodes that run close to the ISP's own infrastructure—assisting support workflows, diagnostics, and configuration checks without relying solely on heavy external cloud pipelines.",
      "By connecting structured network telemetry and support playbooks to specialized edge AI agents, ISPs can respond faster while keeping operational data under local control.",
      "Every ISP environment has different subscriber volumes, billing systems, and network hardware. Starting with a focused consultancy scope ensures Jetson nodes integrate cleanly with your existing operations.",
    ],
    image: "/images/blog/ai-swarm-deployment.png",
    imageAlt: "AI Swarm deployment with Jetson edge nodes for remote ISPs",
    imageFit: "cover",
    publishedAt: "June 8, 2025",
    readTime: "5 min read",
    author: "Tishri Clarin",
    authorPosition: "Founder & Principal Network Architect",
    authorCompany: "VisualSec",
    keywords: [
      "ai swarm",
      "jetson",
      "edge ai",
      "automation",
      "diagnostics",
      "rural isp",
      "support",
    ],
    relatedProductHref: "/products?app=ai-swarm",
    relatedProductLabel: "Explore AI Swarm",
  },
];

export const allArticles: readonly BlogArticle[] = [
  featuredArticle,
  ...regularArticles,
];

export function getArticleBySlug(slug: string): BlogArticle | undefined {
  return allArticles.find((article) => article.slug === slug);
}

export function getRelatedArticles(
  currentSlug: string,
  limit = 3
): readonly BlogArticle[] {
  const current = getArticleBySlug(currentSlug);
  const others = allArticles.filter((article) => article.slug !== currentSlug);
  if (!current) return others.slice(0, limit);

  const sameCategory = others.filter((a) => a.category === current.category);
  const otherCategory = others.filter((a) => a.category !== current.category);
  return [...sameCategory, ...otherCategory].slice(0, limit);
}

// Keep legacy exports for backward compatibility with any external imports.
export type BlogPost = BlogArticle;
export const blogPosts = regularArticles;
export const featuredBlog = {
  title: featuredArticle.title,
  summary: featuredArticle.description,
};
