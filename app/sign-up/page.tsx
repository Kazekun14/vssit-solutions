import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a VisualSec account.",
};

function SignUpFallback() {
  return (
    <div className="mx-auto w-full max-w-[560px] space-y-5 py-4">
      <div className="h-8 w-52 animate-pulse rounded bg-black/[0.06]" />
      <div className="h-4 w-72 animate-pulse rounded bg-black/[0.05]" />
      <div className="space-y-4 pt-2">
        <div className="h-11 w-full animate-pulse rounded bg-black/[0.05]" />
        <div className="h-11 w-full animate-pulse rounded bg-black/[0.05]" />
        <div className="h-11 w-full animate-pulse rounded bg-black/[0.05]" />
        <div className="h-11 w-full animate-pulse rounded bg-black/[0.05]" />
        <div className="h-12 w-full animate-pulse rounded bg-black/[0.07]" />
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <main className="flex flex-1 items-start justify-center bg-white px-6 pb-16 pt-10 sm:pb-20 sm:pt-14">
      <Suspense fallback={<SignUpFallback />}>
        <SignUpForm />
      </Suspense>
    </main>
  );
}
