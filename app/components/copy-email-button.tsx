"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);

      toast.success("Email copied!", {
        description: email,
        action: {
          label: "Open Mail",
          onClick: () => {
            window.location.href = `mailto:${email}`;
          },
        },
      });
    } catch {
      toast.error("Couldn't copy automatically", { description: email });
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy email address ${email}`}
      className="group relative inline-flex cursor-pointer overflow-hidden rounded-full p-[3px] font-display shadow-[0_0_50px_-15px_rgba(247,200,75,0.6)] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#F7C84B] focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none"
    >
      <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FFE08A_0%,#F7C84B_50%,#E8A82D_100%)] motion-reduce:animate-none" />
      <span className="relative inline-flex h-full w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-[#E8A82D] via-[#F7C84B] to-[#E8A82D] px-6 py-3.5 text-lg font-medium tracking-wide text-[#1A1205] backdrop-blur-3xl transition-[filter] duration-300 group-hover:brightness-110 sm:gap-3 sm:px-12 sm:py-5 sm:text-2xl md:px-20 md:py-6 md:text-4xl">
        {copied ? (
          <Check className="h-4 w-4 sm:h-6 sm:w-6 md:h-8 md:w-8" />
        ) : (
          <Copy className="h-4 w-4 sm:h-6 sm:w-6 md:h-8 md:w-8" />
        )}
        <span>{copied ? "EMAIL COPIED" : "Let's Work Together"}</span>
      </span>
    </button>
  );
}
