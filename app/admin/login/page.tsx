"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyAuthChange } from "@/lib/auth-client";

export default function Login() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const field = "mt-2 h-12 w-full rounded-lg border border-[#cdd9e8] bg-white px-3.5 text-base font-normal text-[#142f50] outline-none transition-shadow focus:border-[#0064e0] focus:ring-4 focus:ring-blue-100 sm:text-sm";

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10 text-[#122f50]">
      <div className="w-full max-w-[436px]">
        <div className="mb-7 flex items-center justify-center gap-2 text-2xl font-bold tracking-tight">
          <Image src="/vssit-solutions-logo.svg" alt="" width={44} height={44} unoptimized />
          VisualSec
        </div>
        <form
          aria-labelledby="login-heading"
          className="rounded-2xl border border-[#dfe8f3] bg-white px-6 py-8 shadow-[0_18px_60px_-28px_#173c7040] sm:p-10"
          onSubmit={async event => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              const data = new FormData(event.currentTarget);
              const res = await fetch("/api/auth/sign-in", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: data.get("email"), password: data.get("password"), teamLogin: true })
              });
              if (res.ok) {
                notifyAuthChange((await res.json()).user);
                router.replace("/admin");
                router.refresh();
                return;
              }
              setError(res.status === 429 ? "Too many attempts. Try again later." : "Check your credentials and team access.");
            } catch { setError("Unable to connect. Please try again."); }
            setBusy(false);
          }}
        >
          <h1 id="login-heading" className="text-[28px] font-semibold tracking-[-0.035em]">Team sign in</h1>
          <p className="mt-1.5 mb-7 text-sm leading-6 text-[#586d85]">Sign in to manage the VisualSec website.</p>
          <label htmlFor="team-email" className="text-sm font-semibold">Email address</label>
          <input id="team-email" className={field} suppressHydrationWarning required type="email" name="email" autoComplete="username" />
          <label htmlFor="team-password" className="mt-5 block text-sm font-semibold">Password</label>
          <div className="relative">
            <input id="team-password" className={field + " pr-12"} suppressHydrationWarning required type={visible ? "text" : "password"} name="password" autoComplete="current-password" />
            <button
              suppressHydrationWarning
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
              className="absolute right-1 bottom-1 grid size-10 cursor-pointer place-items-center rounded-md text-[#60758c] hover:bg-blue-50 hover:text-[#0064e0] focus-visible:outline-[#0064e0]"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {visible && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
          <button suppressHydrationWarning type="submit" disabled={busy} className="mt-7 h-12 w-full cursor-pointer rounded-lg bg-[#0064e0] text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0064e0] disabled:opacity-60">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
