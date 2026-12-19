"use client";

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import gsap from "gsap";
import { Maximize2 } from "lucide-react";
import {
  cloudinarySrcSet,
  cloudinaryUrl,
  type CloudinaryAsset,
} from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import { Lightbox } from "./lightbox";

const THUMB_WIDTHS = [320, 480, 640];
const THUMB_SIZES =
  "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

const REST_SHADOW = "0 0 0 1px rgba(255,255,255,0.1), 0 0 0 0 rgba(232,168,45,0)";
const HOVER_SHADOW =
  "0 0 0 1px rgba(247,200,75,0.42), 0 16px 38px -24px rgba(232,168,45,0.42)";
const GLARE_BACKGROUND =
  "radial-gradient(280px circle at 50% 50%, rgba(255,236,170,0.34), rgba(247,200,75,0.12) 45%, transparent 70%)";

export function PortfolioGallery({ images }: { images: CloudinaryAsset[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center text-sm text-white/60 sm:text-base">
        The portfolio is being updated. Please check back soon.
      </div>
    );
  }

  return (
    <>
      {/* Balanced masonry: CSS columns keep every column roughly equal in
          height, and aspect ratios from Cloudinary prevent layout shift. */}
      <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4 xl:columns-5 xl:gap-5">
        {images.map((image, index) => (
          <PortfolioCard
            key={image.publicId}
            image={image}
            index={index}
            total={images.length}
            priority={index < 6}
            onOpen={() => setActiveIndex(index)}
          />
        ))}
      </div>

      {activeIndex !== null && (
        <Lightbox
          assets={images}
          index={activeIndex}
          onIndexChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </>
  );
}

type PortfolioCardProps = {
  image: CloudinaryAsset;
  index: number;
  total: number;
  priority: boolean;
  onOpen: () => void;
};

type Quick = ReturnType<typeof gsap.quickTo>;

type HoverMotion = {
  rotateX: Quick;
  rotateY: Quick;
  imgX: Quick;
  imgY: Quick;
  glareX: Quick;
  glareY: Quick;
  chipX: Quick;
  chipY: Quick;
};

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function PortfolioCard({
  image,
  index,
  total,
  priority,
  onOpen,
}: PortfolioCardProps) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);
  const motionRef = useRef<HoverMotion | null>(null);
  const hoveredRef = useRef(false);

  const hasDimensions = Boolean(image.width && image.height);
  const projectNumber = String(index + 1).padStart(2, "0");

  // Images can finish loading from cache before React hydrates and attaches
  // onLoad, so check once on mount as well.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  // Stop any in-flight hover tweens if the card unmounts mid-animation.
  useEffect(() => {
    return () => {
      const targets = [
        cardRef.current,
        imgRef.current,
        overlayRef.current,
        labelRef.current,
        chipRef.current,
        glareRef.current,
      ].filter(Boolean) as Element[];
      gsap.killTweensOf(targets);
    };
  }, []);

  const getMotion = (): HoverMotion | null => {
    if (motionRef.current) return motionRef.current;

    const card = cardRef.current;
    const img = imgRef.current;
    const glare = glareRef.current;
    const chip = chipRef.current;
    if (!card || !img || !glare || !chip) return null;

    motionRef.current = {
      rotateX: gsap.quickTo(card, "rotationX", { duration: 0.8, ease: "power3.out" }),
      rotateY: gsap.quickTo(card, "rotationY", { duration: 0.8, ease: "power3.out" }),
      imgX: gsap.quickTo(img, "x", { duration: 0.9, ease: "power3.out" }),
      imgY: gsap.quickTo(img, "y", { duration: 0.9, ease: "power3.out" }),
      glareX: gsap.quickTo(glare, "x", { duration: 0.65, ease: "power3.out" }),
      glareY: gsap.quickTo(glare, "y", { duration: 0.65, ease: "power3.out" }),
      chipX: gsap.quickTo(chip, "x", { duration: 0.45, ease: "power3.out" }),
      chipY: gsap.quickTo(chip, "y", { duration: 0.45, ease: "power3.out" }),
    };
    return motionRef.current;
  };

  /** Position the "View" pill inside the card, clamped to its edges. */
  const chipTarget = (clientX: number, clientY: number) => {
    const card = cardRef.current;
    const chip = chipRef.current;
    if (!card || !chip) return { x: 0, y: 0 };

    const rect = card.getBoundingClientRect();
    const width = chip.offsetWidth;
    const height = chip.offsetHeight;
    return {
      x: clamp(clientX - rect.left - width / 2, 10, Math.max(10, rect.width - width - 10)),
      y: clamp(clientY - rect.top - height / 2, 10, Math.max(10, rect.height - height - 10)),
    };
  };

  const animateIn = (clientX: number, clientY: number) => {
    const card = cardRef.current;
    const img = imgRef.current;
    const glare = glareRef.current;
    const overlay = overlayRef.current;
    const label = labelRef.current;
    const chip = chipRef.current;
    if (!card || !img || !glare || !overlay || !label || !chip) return;

    hoveredRef.current = true;
    gsap.killTweensOf([card, img, glare, overlay, label, chip]);

    const start = chipTarget(clientX, clientY);
    gsap.set(chip, { x: start.x, y: start.y });
    motionRef.current = null;
    getMotion();

    gsap.set(card, { zIndex: 20, transformPerspective: 900 });

    gsap.to(card, {
      y: -4,
      scale: 1.012,
      boxShadow: HOVER_SHADOW,
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(img, {
      scale: 1.04,
      duration: 1,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(glare, {
      opacity: 0.85,
      duration: 0.5,
      ease: "power2.out",
      overwrite: "auto",
    });
    gsap.to(overlay, {
      opacity: 1,
      duration: 0.4,
      ease: "power2.out",
      overwrite: "auto",
    });
    gsap.fromTo(
      label,
      { y: -6, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.38,
        delay: 0.03,
        ease: "power3.out",
        overwrite: "auto",
      },
    );
    gsap.fromTo(
      chip,
      { opacity: 0, scale: 0.72, rotate: -8 },
      {
        opacity: 1,
        scale: 1,
        rotate: 0,
        duration: 0.36,
        delay: 0.03,
        ease: "power3.out",
        overwrite: "auto",
      },
    );
  };

  const animateOut = () => {
    if (!hoveredRef.current) return;
    hoveredRef.current = false;

    const card = cardRef.current;
    const img = imgRef.current;
    const glare = glareRef.current;
    const overlay = overlayRef.current;
    const label = labelRef.current;
    const chip = chipRef.current;
    if (!card || !img || !glare || !overlay || !label || !chip) return;

    const motion = motionRef.current;
    motion?.rotateX(0);
    motion?.rotateY(0);
    motion?.imgX(0);
    motion?.imgY(0);
    motion?.glareX(0);
    motion?.glareY(0);

    gsap.to(card, {
      y: 0,
      scale: 1,
      boxShadow: REST_SHADOW,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
      onComplete: () => gsap.set(card, { zIndex: "auto" }),
    });
    gsap.to(img, {
      scale: 1,
      duration: 0.65,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(glare, {
      opacity: 0,
      duration: 0.3,
      ease: "power2.out",
      overwrite: "auto",
    });
    gsap.to(overlay, {
      opacity: 0,
      duration: 0.28,
      ease: "power2.out",
      overwrite: "auto",
    });
    gsap.to(label, {
      y: -5,
      opacity: 0,
      duration: 0.2,
      ease: "power2.in",
      overwrite: "auto",
    });
    gsap.to(chip, {
      opacity: 0,
      scale: 0.82,
      rotate: -4,
      duration: 0.2,
      ease: "power2.in",
      overwrite: "auto",
    });
  };

  const handlePointerEnter = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch" || reducedMotion()) return;
    animateIn(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch" || reducedMotion()) return;
    const card = cardRef.current;
    const chip = chipRef.current;
    const motion = motionRef.current;
    if (!card || !chip || !motion) return;

    const rect = card.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const nx = localX / rect.width - 0.5;
    const ny = localY / rect.height - 0.5;

    motion.rotateY(nx * 5);
    motion.rotateX(ny * -5);
    motion.imgX(nx * -10);
    motion.imgY(ny * -10);
    motion.glareX(nx * rect.width * 0.85);
    motion.glareY(ny * rect.height * 0.85);

    const next = chipTarget(event.clientX, event.clientY);
    motion.chipX(next.x);
    motion.chipY(next.y);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch") return;
    animateOut();
  };

  const handleFocus = (event: ReactFocusEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.matches(":focus-visible") || reducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const visibleY = clamp(
      window.innerHeight / 2,
      rect.top + 40,
      Math.max(rect.top + 40, rect.bottom - 40),
    );
    animateIn(rect.left + rect.width / 2, visibleY);
  };

  const handleBlur = () => {
    animateOut();
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onOpen}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      aria-label={`Open project ${index + 1} of ${total} in full screen`}
      className="group relative mb-3 block w-full break-inside-avoid rounded-lg bg-white/[0.04] text-left shadow-[0_0_0_1px_rgba(255,255,255,0.1)] focus-visible:[outline:2px_solid_#F7C84B] focus-visible:[outline-offset:4px] sm:mb-4 sm:rounded-xl xl:mb-5"
    >
      <div
        className="relative w-full overflow-hidden rounded-[inherit]"
        style={
          hasDimensions
            ? { aspectRatio: `${image.width} / ${image.height}` }
            : undefined
        }
      >
        {!loaded && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.07] via-[#E8A82D]/[0.05] to-[#E8A82D]/[0.14]" />
        )}

        <img
          ref={imgRef}
          src={cloudinaryUrl(image.publicId, { width: 480 })}
          srcSet={cloudinarySrcSet(image.publicId, THUMB_WIDTHS)}
          sizes={THUMB_SIZES}
          alt={`Email design project ${index + 1}`}
          width={hasDimensions ? (image.width ?? undefined) : undefined}
          height={hasDimensions ? (image.height ?? undefined) : undefined}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={cn(
            "transition-opacity duration-300",
            hasDimensions
              ? "absolute inset-0 h-full w-full object-cover"
              : "block h-auto w-full",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />

        {/* Warm glare that follows the cursor */}
        <span
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen"
          style={{ background: GLARE_BACKGROUND }}
        />

        {/* Top scrim + project number */}
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-x-0 top-0 flex justify-start bg-gradient-to-b from-black/70 via-black/25 to-transparent p-3 opacity-0 sm:p-4"
        >
          <span
            ref={labelRef}
            className="rounded-full border border-[#F7C84B]/30 bg-black/55 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-[#F7C84B] uppercase opacity-0 backdrop-blur-md sm:text-[11px]"
          >
            Project {projectNumber}
          </span>
        </div>

        {/* Floating "View" pill that follows the cursor */}
        <div
          ref={chipRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 flex items-center gap-1.5 rounded-full bg-[#F7C84B] px-3.5 py-2 text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap text-[#1A1205] uppercase opacity-0 shadow-[0_10px_30px_rgba(232,168,45,0.45)] sm:text-xs"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          View
        </div>
      </div>
    </button>
  );
}
