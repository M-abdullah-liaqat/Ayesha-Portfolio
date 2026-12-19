"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { cloudinaryUrl, type CloudinaryAsset } from "@/lib/cloudinary";

const SPEED_DURATION = {
  fast: "22s",
  normal: "40s",
  slow: "70s",
} as const;

type LogoMarqueeProps = {
  logos: CloudinaryAsset[];
  direction?: "left" | "right";
  speed?: keyof typeof SPEED_DURATION;
  pauseOnHover?: boolean;
  className?: string;
};

/**
 * Seamless, CSS-only logo marquee. The list is rendered twice so translating
 * the track by -50% loops without a visible jump. Logos come from Cloudinary
 * (`logo-1.jpg`, `logo-2.jpg`, ...). Renders nothing until at least one logo
 * exists, so there is never a strip of broken images.
 */
export function LogoMarquee({
  logos,
  direction = "left",
  speed = "normal",
  pauseOnHover = true,
  className,
}: LogoMarqueeProps) {
  if (logos.length === 0) return null;

  const style = {
    "--animation-duration": SPEED_DURATION[speed],
    animationDirection: direction === "left" ? "normal" : "reverse",
  } as CSSProperties;

  return (
    <div
      className="w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]"
      aria-label="Client logos"
    >
      <div
        className={cn(
          "flex w-max animate-marquee",
          pauseOnHover && "hover:[animation-play-state:paused]",
          "motion-reduce:[animation-play-state:paused]",
          className,
        )}
        style={style}
      >
        {(["original", "clone"] as const).map((group) => (
          <ul
            key={group}
            aria-hidden={group === "clone" ? true : undefined}
            className="flex shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16"
          >
            {logos.map((logo) => (
              <li key={`${group}-${logo.publicId}`} className="shrink-0">
                <img
                  src={cloudinaryUrl(logo.publicId, { height: 144 })}
                  alt={group === "original" ? `Client logo ${logo.publicId}` : ""}
                  width={logo.width && logo.height ? Math.round((144 * logo.width) / logo.height) : undefined}
                  height={logo.height ? 144 : undefined}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="h-10 w-auto max-w-[150px] select-none object-contain opacity-80 transition-opacity duration-300 hover:opacity-100 sm:h-12 sm:max-w-[185px]"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
