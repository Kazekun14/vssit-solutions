"use client";

import { useState } from "react";

const inputClass =
  "mt-1.5 h-11 w-full rounded border border-[#333333]/25 bg-white px-3.5 text-sm font-medium text-[#333333] transition-[border-color,box-shadow] placeholder:text-[#333333]/40 hover:border-[#333333]/50 focus:border-[#0064e0] focus:outline-none focus:ring-2 focus:ring-[#0064e0]/15";

const labelClass = "block text-sm font-semibold text-[#333333]";

export function ContactMessage() {
  const [status, setStatus] = useState("");
  return (
    <section
      id="message-form"
      aria-labelledby="message-heading"
      className="scroll-mt-24 rounded-md border border-black/10 bg-white p-6 sm:p-8 lg:p-10"
    >
      <h2
        id="message-heading"
        className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-2xl"
      >
        Send us a message
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-[#526477]">
        Tell us about your project, technical question, or licensing inquiry.
        All fields are required.
      </p>

      <form
        action="/api/contact"
        onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          setStatus("Sending…");
          try {
            const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
            if (response.ok) {
              form.reset();
              setStatus("Thank you. Your message has reached the VisualSec team.");
            } else {
              setStatus(response.status === 429 ? "Please wait before sending another message." : "Unable to send. Check your details and try again.");
            }
          } catch { setStatus("Connection failed. Please try again."); }
        }}
        method="POST"
        className="mt-7 space-y-5"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-first-name" className={labelClass}>
              First name
            </label>
            <input
              id="contact-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              required
              maxLength={100}
              pattern=".*\S.*"
              placeholder="Juan"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="contact-last-name" className={labelClass}>
              Last name
            </label>
            <input
              id="contact-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              required
              maxLength={100}
              pattern=".*\S.*"
              placeholder="Dela Cruz"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-email" className={labelClass}>
              Email address
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@company.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="contact-phone" className={labelClass}>
              Phone number
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              maxLength={40}
              pattern=".*[0-9].*"
              placeholder="+63 9XX XXX XXXX"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-message" className={labelClass}>
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            maxLength={5000}
            rows={5}
            placeholder="How can we help you?"
            className="mt-1.5 w-full resize-y rounded border border-[#333333]/25 bg-white px-3.5 py-3 text-sm font-medium leading-6 text-[#333333] transition-[border-color,box-shadow] placeholder:text-[#333333]/40 hover:border-[#333333]/50 focus:border-[#0064e0] focus:outline-none focus:ring-2 focus:ring-[#0064e0]/15"
          />
        </div>

        <div className="pt-1">
          <button
            type="submit" disabled={status === "Sending…"}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded bg-[#0064e0] px-7 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] sm:w-auto"
          >
            Send message
          </button>
        </div>
        <p role="status">{status}</p>
      </form>
    </section>
  );
}
