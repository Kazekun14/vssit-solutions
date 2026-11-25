const inputStyle = "mt-2 min-h-12 w-full rounded-xl border border-[#d6e0eb] bg-[#f5f8fc] px-4 py-3.5 text-base text-[#00234b] transition-colors placeholder:text-[#718194] hover:border-[#9fb8d0] focus:border-[#3876a8] focus:bg-white focus:outline-2 focus:outline-offset-2 focus:outline-[#3876a8] motion-reduce:transition-none";

export function ContactMessage() {
  return (
    <section data-motion="scale" data-stagger="3" id="message-form" aria-labelledby="message-heading" className="mx-auto w-full max-w-[720px] scroll-mt-24 rounded-[1.75rem] border border-[#dce6f0] bg-white bg-[linear-gradient(155deg,#f0f6fd_0%,#ffffff_32%,#ffffff_100%)] px-5 py-8 shadow-[0_20px_70px_-30px_rgba(0,35,75,0.22)] sm:px-10 sm:py-11 lg:px-12">
      <h2 id="message-heading" className="text-center text-2xl font-semibold tracking-[-0.035em] text-[#00234b] sm:text-3xl">Send us a message</h2>
      <p className="mx-auto mt-3 max-w-[440px] text-center text-base leading-7 text-[#526477]">Tell us what you have in mind. We&apos;ll take it from there.</p>
      <form action="https://formspree.io/f/mjkrrkqw" method="POST" aria-describedby="form-help" className="mt-8 space-y-6">
        <p id="form-help" className="text-center text-sm text-[#526477]">All fields are required.</p>
        <div>
          <label htmlFor="contact-name" className="text-sm font-semibold text-[#00234b]">Full name</label>
          <input id="contact-name" name="name" autoComplete="name" required maxLength={100} pattern={".*\\S.*"} placeholder="Your full name" className={inputStyle} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="contact-email" className="text-sm font-semibold text-[#00234b]">Email address</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" className={inputStyle} />
          </div>
          <div className="min-w-0">
            <label htmlFor="contact-phone" className="text-sm font-semibold text-[#00234b]">Phone number</label>
            <input id="contact-phone" name="phone" type="tel" autoComplete="tel" required maxLength={40} pattern=".*[0-9].*" placeholder="+63 9XX XXX XXXX" className={inputStyle} />
          </div>
        </div>
        <div>
          <label htmlFor="contact-message" className="text-sm font-semibold text-[#00234b]">Message</label>
          <textarea id="contact-message" name="message" required maxLength={5000} rows={5} placeholder="How can we help you?" className={`${inputStyle} resize-y`} />
        </div>
        <div className="border-t border-[#e5ecf3] pt-6 text-center">
          <button type="submit" className="inline-flex cursor-pointer min-h-12 w-full items-center justify-center rounded-full bg-[#00234b] px-10 py-3 text-base font-semibold text-white transition-colors duration-[360ms] ease-[cubic-bezier(0.4,0,0.2,1)] hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] motion-reduce:transition-none sm:w-auto">Send message</button>
        </div>
      </form>
    </section>
  );
}



