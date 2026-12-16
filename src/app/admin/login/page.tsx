import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-16">
      <div className="w-full max-w-[25rem]">
        <Logo variant="full" className="mx-auto w-36" priority />
        <div className="mt-12 rounded-[var(--radius-panel)] border border-line bg-ink-2 p-6 sm:p-8">
          <h1 className="title text-[1.375rem]">Administrator sign in</h1>
          <p className="mt-1.5 text-sm text-mute">For MIDNIGHT club administrators only.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
