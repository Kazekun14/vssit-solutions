import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getProduct, products, type Product } from "../../../lib/products";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <ProductDetails product={product} />;
}

function ProductDetails({ product }: { product: Product }) {
  return (
    <main className="flex-1 px-5 pb-16 pt-7 sm:px-8 sm:pb-24 sm:pt-10">
      <div className="mx-auto max-w-[1120px]">
        <section aria-labelledby="product-title" className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <header className="min-w-0 max-w-[560px] py-4 sm:py-6 lg:py-10">
            <h1 id="product-title" className="text-[clamp(2.25rem,4.2vw,3.5rem)] font-semibold leading-[1.12] tracking-[-0.045em] text-[#00234b] [text-wrap:balance]">{product.name}</h1>
            <p className="mt-6 max-w-[480px] text-base leading-8 text-[#526477] sm:mt-7 sm:text-lg sm:leading-9">{product.description}</p>
            <div className="mt-8 max-w-[480px] border-t border-[#d6e2ee] pt-6">
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[#00234b]">{product.licensing.heading}</h2>
              <p className="mt-3 text-sm leading-7 text-[#526477]">{product.licensing.description}</p>
              <a href="tel:+639561886605" className="mt-3 inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-[#3876a8] underline decoration-[#bdcfe1] underline-offset-4 transition-colors hover:text-[#00234b] hover:decoration-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] motion-reduce:transition-none">
                {product.licensing.actionLabel}
                <span className="sr-only">: call +63 956 188 6605</span>
              </a>
            </div>
          </header>
          <figure className="min-w-0 overflow-hidden rounded-2xl border border-[#dce5ee] bg-white shadow-[0_12px_40px_-24px_rgba(0,35,75,0.2)]">
            <div className="relative m-2 overflow-hidden rounded-xl bg-[linear-gradient(150deg,#ffffff,#f1f5f9)] sm:m-3">
              <div className="relative aspect-[4/3]">
                <Image src={`/images/products/${product.image}`} alt={`${product.name} product artwork`} fill loading="eager" sizes="(min-width: 1200px) 479px, (min-width: 1024px) 45vw, (min-width: 640px) calc(100vw - 88px), calc(100vw - 56px)" className="object-contain p-5 sm:p-8" />
              </div>
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 bg-white px-6 pb-6 pt-4 sm:px-8 sm:pb-7">
              <span className="text-base font-semibold leading-6 tracking-[-0.025em] text-[#00234b]">{product.category}</span>
              <span className="text-sm font-medium leading-6 tracking-[0.025em] text-[#6b7e91]">VSSIT Solutions</span>
            </figcaption>
          </figure>
        </section>
        <section aria-labelledby="features-heading" className="mt-14 grid gap-7 border-t border-[#d6e2ee] pt-10 sm:mt-20 sm:pt-12 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <h2 id="features-heading" className="text-2xl font-semibold tracking-[-0.03em] text-[#00234b]">Key capabilities</h2>
            <p className="mt-3 text-base leading-7 text-[#526477]">Built around your network and everyday operations.</p>
          </div>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {product.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 border-b border-[#dfe7ef] py-5 text-base leading-7 text-[#00234b]">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-1 size-5 shrink-0 text-[#3876a8]"><path d="m4.5 10 3.5 3.5 7.5-7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {feature}
              </li>
            ))}
          </ul>
        </section>
        <aside aria-labelledby="consultation-heading" className="mt-12 flex flex-col gap-5 rounded-2xl border border-[#dfe7ef] bg-white/70 p-6 sm:mt-16 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div>
            <h2 id="consultation-heading" className="text-xl font-semibold tracking-[-0.025em] text-[#00234b]">Let&apos;s talk about your requirements.</h2>
            <p className="mt-2 max-w-[620px] text-base leading-7 text-[#526477]">Share your network needs with our team to discuss how this solution fits your business.</p>
          </div>
          <a href="https://visualsec.solutions/contact.html" className="inline-flex min-h-12 shrink-0 items-center justify-center self-start rounded-lg border border-[#bdcfe1] px-5 py-3 text-sm font-semibold text-[#00234b] transition-colors hover:border-[#3876a8] hover:bg-[#edf3fa] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] lg:self-auto">{product.cta}</a>
        </aside>
      </div>
    </main>
  );
}
