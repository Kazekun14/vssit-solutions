import type { Metadata } from "next";
import Image from "next/image";
import Link from "../top-navigation-link";
import { products } from "../../lib/products";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore StarStream IPTV, StarStream IPTV Server, RadiusT Billing, AI Swarm, and VisionDNS from VSSIT Solutions.",
};



export default function Products() {
  return (
    <main className="flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-[1120px]">
        <header className="mx-auto mb-10 max-w-[760px] text-center sm:mb-14">
          <p data-motion="up" data-motion-hero data-stagger="0" className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3876a8]">Our products</p>
          <h1 data-motion="up" data-motion-hero data-stagger="1" className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.12] tracking-[-0.04em] text-[#00234b] [text-wrap:balance]">
            Built for your network.<br />
            <span className="text-[#3876a8]">Designed for what&apos;s next.</span>
          </h1>
          <p data-motion="up" data-motion-hero data-stagger="2" className="mx-auto mt-5 max-w-[590px] text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">
            Deliver better viewing experiences, simplify ISP operations, and strengthen network protection with solutions from VSSIT.
          </p>
        </header>

        <section aria-label="Products" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
          {products.map((product, index) => (
            <Link href={`/products/${product.slug}`} aria-labelledby={`product-${product.slug}`} key={product.slug} data-motion="card" data-stagger={String(index % 3)} className="group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] flex flex-col overflow-hidden rounded-2xl border border-[#dfe7ef] bg-white/95 shadow-[0_6px_24px_-16px_rgba(0,35,75,0.18)] transition-[border-color,box-shadow] duration-300 hover:border-[#bdcfe1] hover:shadow-[0_14px_36px_-20px_rgba(0,35,75,0.28)] motion-reduce:transition-none lg:col-span-2 lg:[&:nth-child(4)]:col-start-2">
              <div className="relative m-3 mb-0 aspect-[3/2] overflow-hidden rounded-xl bg-[linear-gradient(145deg,#f8fafc,#eef3f8)]">
                <Image
                  src={`/images/products/${product.image}`}
                  alt={`${product.name} product artwork`}
                  fill
                  loading="eager"
                  sizes="(min-width: 1280px) 358px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-contain p-4"
                />
              </div>
              <div className="flex flex-1 flex-col px-6 pb-7 pt-6">
                <h2 id={`product-${product.slug}`} className="text-lg font-semibold leading-7 tracking-[-0.025em] text-[#00234b]">
                  {product.name}
                </h2>
                <p className="mt-3 text-sm leading-7 text-[#526477]">
                  {product.description}
                </p>
              </div>
            </Link>
          ))}
        </section>

        <section data-motion="scale" aria-labelledby="contact-heading" className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#d6e2ee] bg-[linear-gradient(120deg,#edf3fa,rgba(255,255,255,0.9))] p-7 sm:p-9 lg:flex-row lg:items-center">
          <div className="max-w-[620px]">
            <h2 id="contact-heading" className="text-2xl font-semibold leading-tight tracking-[-0.03em] text-[#00234b]">Let&apos;s find the right fit for your business.</h2>
            <p className="mt-3 text-sm leading-7 text-[#526477]">Tell us what you&apos;re building. We&apos;ll help you explore the products that match your network and operational needs.</p>
          </div>
          <a
            href="https://visualsec.solutions/contact.html"
            className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-lg bg-[#00234b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]"
          >
            Talk to our team
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </a>
        </section>
      </div>
    </main>
  );
}
