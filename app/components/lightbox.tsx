"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { cloudinaryUrl, type CloudinaryAsset } from "@/lib/cloudinary";

gsap.registerPlugin(useGSAP);

const MIN_SCALE = 1;
// Long email screenshots are tiny when fit to screen, so allow deep zoom.
const MAX_SCALE = 10;
const ZOOM_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const FULL_IMAGE_WIDTH = 2000;

type Offset = { x: number; y: number };

type LightboxProps = {
  assets: CloudinaryAsset[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

type GestureState =
  | {
      mode: "pan";
      pointerId: number;
      startX: number;
      startY: number;
      startOffset: Offset;
      startScale: number;
      moved: boolean;
    }
  | {
      mode: "pinch";
      startDistance: number;
      startMid: Offset;
      startScale: number;
      startOffset: Offset;
    }
  | null;

const controlButtonClass =
  "inline-flex items-center justify-center rounded-full border border-white/15 bg-white/10 text-white shadow-lg shadow-black/30 backdrop-blur-md transition hover:bg-white/20 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C84B] disabled:pointer-events-none disabled:opacity-35";

export function Lightbox({
  assets,
  index,
  onIndexChange,
  onClose,
}: LightboxProps) {
  const asset = assets[index];
  const total = assets.length;

  const [scale, setScale] = useState(MIN_SCALE);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [smooth, setSmooth] = useState(true);
  const [loadedPublicId, setLoadedPublicId] = useState<string | null>(null);
  const loaded = loadedPublicId === asset.publicId;

  const dialogRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointersRef = useRef(new Map<number, Offset>());
  const gestureRef = useRef<GestureState>(null);
  const ignoreNextClickRef = useRef(false);
  const closingRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const directionRef = useRef(1);
  const previousIndexRef = useRef(index);
  const stateRef = useRef<{ scale: number; offset: Offset }>({
    scale: MIN_SCALE,
    offset: { x: 0, y: 0 },
  });

  const clampOffset = useCallback((next: Offset, nextScale: number): Offset => {
    const viewport = viewportRef.current;
    const image = imageRef.current;
    if (!viewport || !image) return next;

    const maxX = Math.max(
      0,
      (image.offsetWidth * nextScale - viewport.clientWidth) / 2,
    );
    const maxY = Math.max(
      0,
      (image.offsetHeight * nextScale - viewport.clientHeight) / 2,
    );

    return {
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    };
  }, []);

  const applyTransform = useCallback(
    (nextScaleRaw: number, nextOffsetRaw: Offset, animate = true) => {
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, nextScaleRaw),
      );
      const nextOffset =
        nextScale === MIN_SCALE
          ? { x: 0, y: 0 }
          : clampOffset(nextOffsetRaw, nextScale);

      stateRef.current = { scale: nextScale, offset: nextOffset };
      setSmooth(animate);
      setScale(nextScale);
      setOffset(nextOffset);
    },
    [clampOffset],
  );

  const goTo = useCallback(
    (nextIndex: number) => {
      if (total <= 1) return;
      onIndexChange((nextIndex + total) % total);
    },
    [onIndexChange, total],
  );

  const goNext = useCallback(() => {
    directionRef.current = 1;
    goTo(index + 1);
  }, [goTo, index]);
  const goPrev = useCallback(() => {
    directionRef.current = -1;
    goTo(index - 1);
  }, [goTo, index]);

  // Play the exit animation, then unmount via onClose.
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    const dialog = dialogRef.current;
    const content = contentRef.current;
    if (!dialog || !content || reducedMotionRef.current) {
      onClose();
      return;
    }

    gsap.killTweensOf([dialog, content]);
    gsap.to(content, {
      scale: 0.94,
      y: 18,
      opacity: 0,
      duration: 0.24,
      ease: "power2.in",
    });
    gsap.to(dialog, {
      opacity: 0,
      duration: 0.28,
      ease: "power2.in",
      onComplete: onClose,
    });
  }, [onClose]);

  // Opening animation: backdrop fades, the image scales in, controls follow.
  useGSAP(
    () => {
      reducedMotionRef.current = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      closingRef.current = false;
      if (reducedMotionRef.current) return;

      const dialog = dialogRef.current;
      const content = contentRef.current;
      if (!dialog || !content) return;

      const controls = gsap.utils.toArray<HTMLElement>("[data-lb]", dialog);

      gsap.fromTo(
        dialog,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.35,
          ease: "power2.out",
          clearProps: "opacity",
        },
      );
      gsap.fromTo(
        content,
        { scale: 0.9, y: 28, opacity: 0 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: 0.65,
          delay: 0.04,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
      );
      if (controls.length > 0) {
        gsap.fromTo(
          controls,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            delay: 0.1,
            stagger: 0.05,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }
    },
    { scope: dialogRef },
  );

  // Slide/scale the next image in from the direction of travel.
  useEffect(() => {
    if (previousIndexRef.current === index) return;
    previousIndexRef.current = index;
    if (reducedMotionRef.current) return;

    const content = contentRef.current;
    if (!content) return;

    const direction = directionRef.current || 1;
    gsap.killTweensOf(content);
    gsap.fromTo(
      content,
      { x: direction * 90, opacity: 0, scale: 0.93 },
      {
        x: 0,
        opacity: 1,
        scale: 1,
        duration: 0.55,
        ease: "power3.out",
        clearProps: "transform,opacity",
      },
    );
  }, [index]);

  const stepZoom = useCallback(
    (direction: 1 | -1) => {
      const { scale: currentScale, offset: currentOffset } = stateRef.current;
      const nextScale =
        direction > 0
          ? (ZOOM_STEPS.find((step) => step > currentScale + 0.001) ??
            MAX_SCALE)
          : ([...ZOOM_STEPS].reverse().find(
              (step) => step < currentScale - 0.001,
            ) ?? MIN_SCALE);

      if (nextScale === currentScale) return;

      const ratio = nextScale / currentScale;
      applyTransform(
        nextScale,
        nextScale === MIN_SCALE
          ? { x: 0, y: 0 }
          : { x: currentOffset.x * ratio, y: currentOffset.y * ratio },
      );
    },
    [applyTransform],
  );

  // Reset zoom/pan whenever a different image is shown.
  useEffect(() => {
    stateRef.current = { scale: MIN_SCALE, offset: { x: 0, y: 0 } };
    setScale(MIN_SCALE);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
    pointersRef.current.clear();
    gestureRef.current = null;
    ignoreNextClickRef.current = false;
  }, [index]);

  // Handle images that are already cached the moment they mount.
  useEffect(() => {
    const img = imageRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setLoadedPublicId(asset.publicId);
    }
  }, [asset.publicId]);

  // Lock page scroll, move focus into the dialog, restore it on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  // Keyboard controls: Esc closes, arrows navigate, +/- zoom, 0 resets.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          requestClose();
          break;
        case "ArrowRight":
          event.preventDefault();
          goNext();
          break;
        case "ArrowLeft":
          event.preventDefault();
          goPrev();
          break;
        case "+":
        case "=":
          event.preventDefault();
          stepZoom(1);
          break;
        case "-":
        case "_":
          event.preventDefault();
          stepZoom(-1);
          break;
        case "0":
          event.preventDefault();
          applyTransform(MIN_SCALE, { x: 0, y: 0 });
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [applyTransform, goNext, goPrev, requestClose, stepZoom]);

  // Mouse wheel / trackpad zoom, anchored at the cursor.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      const rect = viewport.getBoundingClientRect();
      const focus = {
        x: event.clientX - (rect.left + rect.width / 2),
        y: event.clientY - (rect.top + rect.height / 2),
      };
      const { scale: currentScale, offset: currentOffset } = stateRef.current;
      const factor = Math.exp(-event.deltaY * 0.0015);
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, currentScale * factor),
      );

      if (nextScale === currentScale) return;

      const ratio = nextScale / currentScale;
      applyTransform(
        nextScale,
        {
          x: focus.x - (focus.x - currentOffset.x) * ratio,
          y: focus.y - (focus.y - currentOffset.y) * ratio,
        },
        false,
      );
    };

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, [applyTransform]);

  // Warm the cache for the neighbouring images.
  useEffect(() => {
    if (total <= 1) return;

    [assets[(index + 1) % total], assets[(index - 1 + total) % total]].forEach(
      (neighbour) => {
        const img = new Image();
        img.src = cloudinaryUrl(neighbour.publicId, { width: FULL_IMAGE_WIDTH });
      },
    );
  }, [assets, index, total]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    if (pointersRef.current.size === 0) ignoreNextClickRef.current = false;

    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const { scale: currentScale, offset: currentOffset } = stateRef.current;

    if (pointersRef.current.size === 1) {
      gestureRef.current = {
        mode: "pan",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startOffset: currentOffset,
        startScale: currentScale,
        moved: false,
      };
    } else if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      gestureRef.current = {
        mode: "pinch",
        startDistance: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        startScale: currentScale,
        startOffset: currentOffset,
      };
      ignoreNextClickRef.current = true;
      setDragging(true);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const gesture = gestureRef.current;
    if (!gesture) return;

    if (gesture.mode === "pan" && pointersRef.current.size === 1) {
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;

      if (!gesture.moved && Math.hypot(dx, dy) > 5) {
        gesture.moved = true;
        // A drag/swipe must never be mistaken for a click on the backdrop.
        ignoreNextClickRef.current = true;
        if (gesture.startScale > MIN_SCALE) setDragging(true);
      }

      if (gesture.startScale > MIN_SCALE && gesture.moved) {
        applyTransform(
          gesture.startScale,
          {
            x: gesture.startOffset.x + dx,
            y: gesture.startOffset.y + dy,
          },
          false,
        );
      }
      return;
    }

    if (gesture.mode === "pinch" && pointersRef.current.size >= 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(
          MIN_SCALE,
          gesture.startScale * (distance / gesture.startDistance),
        ),
      );
      const ratio = nextScale / gesture.startScale;
      const startMidX = gesture.startMid.x - centerX;
      const startMidY = gesture.startMid.y - centerY;
      const midX = mid.x - centerX;
      const midY = mid.y - centerY;

      applyTransform(
        nextScale,
        {
          x: midX - ratio * (startMidX - gesture.startOffset.x),
          y: midY - ratio * (startMidY - gesture.startOffset.y),
        },
        false,
      );
    }
  };

  const finishPointer = (
    event: ReactPointerEvent<HTMLDivElement>,
    allowSwipe: boolean,
  ) => {
    const gesture = gestureRef.current;
    const wasSinglePointer = pointersRef.current.size === 1;
    pointersRef.current.delete(event.pointerId);

    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
      setDragging(false);

      // Swipe left/right to change image while not zoomed in.
      if (
        allowSwipe &&
        wasSinglePointer &&
        gesture?.mode === "pan" &&
        gesture.startScale === MIN_SCALE
      ) {
        const dx = event.clientX - gesture.startX;
        const dy = event.clientY - gesture.startY;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) goNext();
          else goPrev();
        }
      }
      return;
    }

    if (pointersRef.current.size === 1) {
      // One finger lifted during a pinch: continue panning with the remaining
      // finger without jumping.
      const [remainingId, remainingPos] = Array.from(
        pointersRef.current.entries(),
      )[0];
      const { scale: currentScale, offset: currentOffset } = stateRef.current;
      gestureRef.current = {
        mode: "pan",
        pointerId: remainingId,
        startX: remainingPos.x,
        startY: remainingPos.y,
        startOffset: currentOffset,
        startScale: currentScale,
        moved: false,
      };
      setDragging(currentScale > MIN_SCALE);
    }
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLImageElement>) => {
    event.stopPropagation();
    const { scale: currentScale, offset: currentOffset } = stateRef.current;

    if (currentScale > MIN_SCALE) {
      applyTransform(MIN_SCALE, { x: 0, y: 0 });
      return;
    }

    const rect = viewportRef.current?.getBoundingClientRect();
    const image = imageRef.current;
    if (!rect || !image || image.offsetWidth === 0) {
      applyTransform(2.5, { x: 0, y: 0 });
      return;
    }

    // Zoom to a readable width (~90% of the viewport, capped at MAX_SCALE)
    // anchored at the clicked point. Works for tiny tall emails and wide ones.
    const targetScale = Math.min(
      MAX_SCALE,
      Math.max(2, (rect.width * 0.9) / image.offsetWidth),
    );
    const focus = {
      x: event.clientX - (rect.left + rect.width / 2),
      y: event.clientY - (rect.top + rect.height / 2),
    };
    const ratio = targetScale;

    applyTransform(targetScale, {
      x: focus.x - (focus.x - currentOffset.x) * ratio,
      y: focus.y - (focus.y - currentOffset.y) * ratio,
    });
  };

  const imageStyle: CSSProperties = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
    transition:
      dragging || !smooth
        ? "none"
        : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
    cursor: scale > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in",
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Project ${index + 1} of ${total} preview`}
      tabIndex={-1}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="fixed inset-0 z-[100] flex flex-col bg-black/80 outline-none backdrop-blur-xl"
    >
      {/* Top bar */}
      <div
        data-lb="top"
        className="relative z-30 flex items-center justify-between gap-3 px-3 py-3 sm:px-6 sm:py-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3.5 py-1.5 text-xs font-medium tabular-nums text-white/85 backdrop-blur-md sm:text-sm">
          <span>
            {index + 1}
            <span className="text-white/40"> / {total}</span>
          </span>
          {asset.width && asset.height ? (
            <span className="hidden text-white/40 sm:inline">
              · {asset.width} × {asset.height}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={requestClose}
          aria-label="Close preview"
          className={`${controlButtonClass} h-10 w-10 sm:h-11 sm:w-11`}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Stage */}
      <div
        ref={viewportRef}
        onClick={(event) => {
          if (ignoreNextClickRef.current) {
            ignoreNextClickRef.current = false;
            return;
          }
          if (event.target === event.currentTarget) requestClose();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishPointer(event, true)}
        onPointerCancel={(event) => finishPointer(event, false)}
        className="relative z-10 flex-1 touch-none select-none overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-3 sm:p-6">
          <div
            ref={contentRef}
            className="pointer-events-none flex h-full w-full items-center justify-center"
          >
            <img
              key={asset.publicId}
              ref={imageRef}
              src={cloudinaryUrl(asset.publicId, { width: FULL_IMAGE_WIDTH })}
              alt={`Email design project ${index + 1}`}
              draggable={false}
              onLoad={() => setLoadedPublicId(asset.publicId)}
              onClick={(event) => event.stopPropagation()}
              onDoubleClick={handleDoubleClick}
              style={imageStyle}
              className={`pointer-events-auto max-h-full max-w-full rounded-md object-contain shadow-[0_25px_80px_-12px_rgba(0,0,0,0.85)] transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
        </div>

        {!loaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-[#F7C84B]" />
          </div>
        )}
      </div>

      {/* Prev / Next */}
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goPrev();
            }}
            data-lb="nav"
            aria-label="Previous project"
            className={`${controlButtonClass} absolute top-1/2 left-2 z-30 h-10 w-10 -translate-y-1/2 sm:left-5 sm:h-12 sm:w-12`}
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
          <button
            type="button"
            data-lb="nav"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            aria-label="Next project"
            className={`${controlButtonClass} absolute top-1/2 right-2 z-30 h-10 w-10 -translate-y-1/2 sm:right-5 sm:h-12 sm:w-12`}
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </>
      )}

      {/* Bottom zoom controls */}
      <div
        data-lb="bottom"
        className="relative z-30 flex items-center justify-center px-4 pt-1 pb-4 sm:pb-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.07] p-1.5 backdrop-blur-md sm:gap-1.5">
          <button
            type="button"
            onClick={() => stepZoom(-1)}
            disabled={scale <= MIN_SCALE}
            aria-label="Zoom out"
            className={`${controlButtonClass} h-9 w-9 border-transparent bg-transparent shadow-none sm:h-10 sm:w-10`}
          >
            <ZoomOut className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            onClick={() => applyTransform(MIN_SCALE, { x: 0, y: 0 })}
            aria-label="Reset zoom"
            title="Reset zoom (0)"
            className="min-w-[3.5rem] rounded-full px-2 py-1.5 text-center text-xs font-medium tabular-nums text-white/85 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C84B] sm:text-sm"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            type="button"
            onClick={() => stepZoom(1)}
            disabled={scale >= MAX_SCALE}
            aria-label="Zoom in"
            className={`${controlButtonClass} h-9 w-9 border-transparent bg-transparent shadow-none sm:h-10 sm:w-10`}
          >
            <ZoomIn className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <span className="mx-0.5 h-5 w-px bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={() => applyTransform(MIN_SCALE, { x: 0, y: 0 })}
            aria-label="Fit image to screen"
            title="Fit to screen"
            className={`${controlButtonClass} h-9 w-9 border-transparent bg-transparent shadow-none sm:h-10 sm:w-10`}
          >
            <Minimize2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
