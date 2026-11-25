import type { Metadata } from "next";
import { ContactMessage } from "./contact-message";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with VSSIT Solutions. Send us a message, explore support resources, or call +63 956-188-6605. Viber and SMS are also available.",
};

const linkStyle = "mt-2 inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-[#245e91] underline decoration-[#bdcfe1] underline-offset-4 transition-colors duration-[360ms] ease-[cubic-bezier(0.4,0,0.2,1)] hover:text-[#00234b] hover:decoration-[#00234b] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]";
const supportOptions = [
  { title: "Chat with us", description: "Connect with our support team on Viber or SMS.", label: "Send an SMS", href: "sms:+639561886605", path: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" },
  { title: "Ask the community", description: "Ask our team about connecting with other users.", label: "Ask our team", href: "#message-form", path: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" },
  { title: "Support center", description: "Browse frequently asked questions to find answers and guidance.", label: "Browse FAQs", href: "https://visualsec.solutions/faq.html", path: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" },
];

export default function ContactPage() {
  return (
    <main className="flex-1 px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-[1120px]">
        <header className="mx-auto mb-12 max-w-[720px] text-center sm:mb-14">
          <p data-motion="up" data-motion-hero data-stagger="0" className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-[#3876a8]">Contact us</p>
          <h1 data-motion="up" data-motion-hero data-stagger="1" className="text-[clamp(2.75rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.055em] text-[#00234b]">Good things start<br className="hidden sm:block" /> with a conversation.</h1>
          <p data-motion="up" data-motion-hero data-stagger="2" className="mx-auto mt-6 max-w-[480px] text-base leading-8 text-[#526477]">We&apos;d love to hear from you. Let&apos;s talk about your questions, your ideas, and how we can help.</p>
        </header>
        <ContactMessage />
        <section aria-labelledby="support-heading" className="mt-16 border-t border-[#d6e2ee] pt-10 text-center sm:mt-20 sm:pt-12">
          <h2 data-motion="up" id="support-heading" className="text-2xl font-semibold tracking-[-0.035em] text-[#00234b]">A little help, your way.</h2>
          <div className="mt-9 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {supportOptions.map((option, index) => (
              <article data-motion="card" data-stagger={String(index)} key={option.title} className="mx-auto flex w-full max-w-[260px] flex-col items-center">
                <svg aria-hidden="true" className="mb-5 text-[#3876a8]" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={option.path} /></svg>
                <h3 className="text-base font-semibold text-[#00234b]">{option.title}</h3>
                <p className="mb-2 mt-3 text-base leading-7 text-[#526477]">{option.description}</p>
                <a href={option.href} className={`${linkStyle} mt-auto`}>{option.label}</a>
              </article>
            ))}
            <article data-motion="card" data-stagger="3" className="mx-auto flex w-full max-w-[260px] flex-col items-center">
              <svg aria-hidden="true" className="mb-5 text-[#3876a8]" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.79a2 2 0 0 1-.45 2.11L8.09 9.89a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.83.58 2.79.7A2 2 0 0 1 22 16.92Z" /></svg>
              <h3 className="text-base font-semibold text-[#00234b]">Call us</h3>
              <p className="mb-2 mt-3 text-base leading-7 text-[#526477]">Reach us during business hours. Viber and SMS are also welcome.</p>
              <a href="tel:+639561886605" className={`${linkStyle} mt-auto`}>+63 956-188-6605</a>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}


