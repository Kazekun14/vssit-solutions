import type { Metadata } from "next";



import Image from "next/image";

export const metadata: Metadata = {
  title: "About",
  description: "Our mission, our story, and the Visual Security support team behind VSS-IT Solutions: intelligent, automated, and secure digital infrastructure.",
};

const team = [
  { name: "Tishri Clarin", role: "Founder & CEO \u00b7 Team Lead", description: "Leads the team with network and software expertise, providing final technical direction." },
  { name: "Jay Rolfe", role: "Head of Network Support", description: "Oversees network support and infrastructure, helping keep systems connected." },
  { name: "Justin Sumalpong", role: "Software Development Lead", description: "Leads software development, guiding the team from implementation to delivery." },
  { name: "Kurt Tangcay", role: "Assistant Software Developer", description: "Supports implementation, testing, documentation, and day-to-day code development." },
  { name: "Abegail Inao", role: "Client Relations", description: "Coordinates support, client follow-ups, and accounting to keep communication clear." },
  { name: "Jenny Clarin", role: "Business Operations Manager", description: "Manages business operations and coordinates the work behind service delivery." },
];

const labelStyle = "text-sm font-semibold uppercase tracking-[0.16em] text-[#3876a8]";
const headingStyle = "text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#00234b] sm:text-4xl";

export default function AboutPage() {
  return (
    <main className="flex-1 px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-[1120px]">
        <header className="about-hero mx-auto max-w-[920px] text-center">
          <p data-motion="up" data-motion-hero data-stagger="0" className={labelStyle}>About VSS-IT Solutions · Our mission</p>
          <h1 data-motion="up" data-motion-hero data-stagger="1" className="mt-6 text-[clamp(2.5rem,5.5vw,4.5rem)] font-semibold leading-[1.1] tracking-[-0.05em] text-[#00234b] [text-wrap:balance]">
            Empowering Networks Through <span className="text-[#3876a8]">Intelligent Solutions.</span>
          </h1>
          <p data-motion="up" data-motion-hero data-stagger="2" className="mx-auto mt-7 max-w-[780px] text-base leading-8 text-[#526477] sm:text-lg">
            At VSS-IT Solutions, our mission is to simplify and secure the digital infrastructure of ISPs, enterprises, and communities. We believe advanced network systems, automation tools, and digital platforms should be accessible, reliable, and built for long-term resilience. Whether it&apos;s through our open technologies or customized deployments, we&apos;re committed to delivering future-ready solutions that work—smart, fast, and secure.
          </p>
          <a data-motion="up" data-motion-hero data-stagger="3" href="#our-story" className="about-story-link">
            <span className="about-story-label">Click to Read Our Story</span>
            <svg aria-hidden="true" viewBox="0 0 40 56" fill="none" stroke="url(#story-chevron-blue)" strokeLinecap="round" strokeLinejoin="round" width="40" height="56" className="about-story-chevrons">
              <defs>
                <linearGradient id="story-chevron-blue" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6ba6d2" />
                  <stop offset="50%" stopColor="#3876a8" />
                  <stop offset="100%" stopColor="#123e68" />
                </linearGradient>
              </defs>
              <path d="m4 7 16 10L36 7" strokeWidth="1.75" />
              <path d="m7 22 13 9 13-9" strokeWidth="2.25" />
              <path d="m10 37 10 8 10-8" strokeWidth="2.75" />
            </svg>
          </a>
        </header>

        <section id="our-story" aria-labelledby="founding-heading" tabIndex={-1} className="about-story-section scroll-mt-28">
          <header data-motion="up" className="about-story-heading">
            <p className={labelStyle}>Our story · The beginning</p>
            <h2 id="founding-heading" className={headingStyle}>Built on expertise.<br />Driven by purpose.</h2>
          </header>
          <div className="about-story-grid">
            <figure data-motion="scale" className="about-story-photo">
              <Image
                src="/images/about/team.jpg"
                alt="Three VSS-IT Solutions team members together at their office workstations"
                width={2048}
                height={1536}
                sizes="(max-width: 1023px) 100vw, 600px"
                className="h-auto w-full rounded-2xl"
              />
              <figcaption>The people behind the solutions.</figcaption>
            </figure>
            <div data-motion="up" data-stagger="1" className="about-story-copy">
            <p>
              VSS-IT Solutions was born from a vision to revolutionize the way ISPs and enterprises manage, protect, and scale their networks. Founded by engineers and innovators with years of hands-on experience in the field, our journey began with one goal: to bring intelligent, automated, and secure digital infrastructure to every corner of the Philippines and beyond. What started as a passion for solving complex problems has grown into a mission-driven company trusted by providers across the nation.
            </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="growth-heading" className="about-story-section about-story-growth">
          <div className="about-story-grid">
            <div>
              <header data-motion="up" className="about-story-heading">
                <p className={labelStyle}>Our journey · What comes next</p>
                <h2 id="growth-heading" className={headingStyle}>Growing together.<br />Building what’s next.</h2>
              </header>
            <p data-motion="up" data-stagger="1" className="about-story-copy">
              From our humble beginnings to becoming a trusted technology partner for ISPs and enterprises, VSS-IT Solutions continues to grow with purpose. Our journey is fueled by innovation, integrity, and a relentless drive to empower digital infrastructure across the nation. As we look ahead, we remain committed to building smarter networks, developing breakthrough solutions, and expanding our impact—locally and globally.
            </p>
            </div>
            <figure data-motion="scale" data-stagger="2" className="about-story-photo about-story-portrait">
              <Image
                src="/images/about/growth-and-beyond.jpg"
                alt="VSS-IT Solutions team collaborating on network equipment and cabling in the office"
                width={1536}
                height={2048}
                sizes="(max-width: 440px) calc(100vw - 40px), 400px"
                className="h-auto w-full rounded-2xl"
              />
              <figcaption>Shared knowledge. Hands-on progress.</figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="team-heading" className="about-team-section">
          <header data-motion="up" className="about-team-header">
            <div>
              <h2 id="team-heading" className="about-team-title">Our Team</h2>
              <p className="about-team-subtitle">The people behind your next step.</p>
            </div>
            <p>Network specialists, software developers, and client support professionals working together to keep your business connected.</p>
          </header>
          <div className="about-team-grid">
            {team.map((member, index) => (
              <article key={member.name} data-motion="card" data-stagger={String(index % 3)} className="about-team-member">
                <div aria-hidden="true" className="about-team-avatar">
                  <svg width="56" height="56" viewBox="0 0 48 48" fill="none">
                    <circle cx="24" cy="17" r="8" fill="currentColor" opacity="0.65" />
                    <path d="M8 43c0-10 6-16 16-16s16 6 16 16" fill="currentColor" opacity="0.4" />
                  </svg>
                </div>
                <h3>{member.name}</h3>
                <p className="about-team-role">{member.role}</p>
                <p className="about-team-description">{member.description}</p>
              </article>
            ))}
          </div>
        </section>


      </div>
    </main>
  );
}





