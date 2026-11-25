"use client";

import { useState } from "react";
import Link from "../top-navigation-link";

type FAQSection = {
  id: string;
  title: string;
  description: string;
  icon: string;
  questions: { question: string; answer: string; href?: string; label?: string }[];
};

export function FAQBrowser({ sections }: { sections: FAQSection[] }) {
  const [selectedId, setSelectedId] = useState("getting-started");
  const selected = sections.find(section => section.id === selectedId) ?? sections[0];

  if (!selected) return null;

  return (
    <div className="grid items-stretch rounded-2xl bg-white shadow-[0_12px_40px_-24px_rgba(0,35,75,0.16)] lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="border-b border-[#e1e9f2] p-4 sm:p-6 lg:border-b-0 lg:border-r lg:py-8">
        <h2 id="faq-category-heading" className="px-3 pt-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#526477]">Explore by category</h2>
        <p className="px-3 pb-5 pt-2 text-sm leading-6 text-[#526477]">Choose a topic to find your answer.</p>
        <nav aria-labelledby="faq-category-heading" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {sections.map(section => {
            const active = section.id === selected.id;
            return (
              <button
                key={section.id}
                type="button"
                aria-pressed={active}
                aria-controls="faq-results"
                onClick={() => setSelectedId(section.id)}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-3 py-4 text-left text-sm font-semibold leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3876a8] motion-reduce:transition-none ${active ? "bg-[#00234b] text-white" : "text-[#526477] hover:bg-[#f0f5fa] hover:text-[#00234b]"}`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0"><path d={section.icon} /></svg>
                <span>{section.title}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <section id="faq-results" aria-labelledby="faq-results-heading" className="min-w-0 p-5 sm:p-8 lg:min-h-[470px]">
        <header className="mb-6 px-2">
          <p className="mb-3 text-sm font-medium text-[#3876a8]" role="status">{selected.questions.length} questions in {selected.title}</p>
          <h2 id="faq-results-heading" className="text-2xl font-semibold tracking-[-0.035em] text-[#00234b] sm:text-3xl">{selected.title}</h2>
          <p className="mt-3 text-base leading-7 text-[#526477]">{selected.description}</p>
        </header>
        <div key={selected.id} className="space-y-3">
          {selected.questions.map(item => (
            <details key={item.question} className="group rounded-xl bg-[#f5f8fc]">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 rounded-xl px-4 py-5 text-base font-semibold leading-7 text-[#00234b] transition-colors hover:bg-[#edf3fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3876a8] motion-reduce:transition-none sm:px-5 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#3876a8] transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <div className="px-4 pb-5 sm:pl-5 sm:pr-12">
                <p className="text-base leading-8 text-[#526477]">{item.answer}</p>
                {item.href && <Link href={item.href} className="mt-3 inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-[#245e91] underline decoration-[#bdcfe1] underline-offset-4 hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3876a8]">{item.label}</Link>}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
