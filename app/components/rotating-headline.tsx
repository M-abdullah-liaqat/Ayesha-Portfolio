"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const PREFIX = ["I", "design", "emails", "that"];

const PHRASES = [
  ["drive", "revenue"],
  ["move", "brands", "forward"],
  ["turn", "clicks", "into", "customers"],
];

const ENTER_DURATION = 1;
const EXIT_DURATION = 0.48;
const HOLD_DURATION = 3;
const ENTER_OFFSET = 0.28;

/**
 * Hero headline with a GSAP-driven rotating ending.
 *
 * Every ending is stacked in the same CSS grid cell, so the hero always
 * reserves the height of the longest phrase and the page never jumps while
 * the text cycles. Words roll up from behind a mask with a slight tilt, and a
 * gold underline draws itself in. The static prefix animates once on load.
 *
 * With `prefers-reduced-motion`, the first phrase is shown statically.
 */
export function RotatingHeadline() {
  const scopeRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const scope = scopeRef.current;
      if (!scope) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const prefixInners = gsap.utils.toArray<HTMLElement>(".headline-prefix-inner", scope);
      const phrases = gsap.utils.toArray<HTMLElement>(".headline-phrase", scope);
      if (phrases.length === 0) return;

      const wordInners = (phrase: HTMLElement) =>
        phrase.querySelectorAll<HTMLElement>(".headline-word-inner");
      const underlines = (phrase: HTMLElement) =>
        phrase.querySelectorAll<SVGPathElement>(".headline-underline");

      // Starting state: everything hidden behind its mask except the stack.
      gsap.set(prefixInners, { x: 0, y: 0, yPercent: 118, rotate: 3, opacity: 0 });
      gsap.set(phrases, { visibility: "hidden" });
      gsap.set(
        phrases.flatMap((phrase) => Array.from(wordInners(phrase))),
        { x: 0, y: 0, yPercent: 118, rotate: 4, opacity: 0 },
      );
      gsap.set(
        phrases.flatMap((phrase) => Array.from(underlines(phrase))),
        { strokeDashoffset: 1, opacity: 0 },
      );
      gsap.set(phrases[0], { visibility: "visible" });

      const enterPhrase = (
        timeline: gsap.core.Timeline,
        phrase: HTMLElement,
        at: number,
      ) => {
        timeline
          .set(phrase, { visibility: "visible" }, at)
          .to(
            wordInners(phrase),
            {
              yPercent: 0,
              rotate: 0,
              opacity: 1,
              duration: ENTER_DURATION,
              ease: "power4.out",
              stagger: 0.07,
            },
            at,
          )
          .to(
            underlines(phrase),
            {
              strokeDashoffset: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power2.inOut",
            },
            at + 0.38,
          );
      };

      const exitPhrase = (
        timeline: gsap.core.Timeline,
        phrase: HTMLElement,
        at: number,
      ) => {
        timeline
          .to(
            wordInners(phrase),
            {
              yPercent: -118,
              rotate: -3,
              opacity: 0,
              duration: EXIT_DURATION,
              ease: "power3.in",
              stagger: 0.028,
            },
            at,
          )
          .to(
            underlines(phrase),
            {
              strokeDashoffset: 1,
              opacity: 0,
              duration: 0.3,
              ease: "power2.in",
            },
            at,
          )
          .set(phrase, { visibility: "hidden" }, at + EXIT_DURATION + 0.2);
      };

      let cycle: gsap.core.Timeline | null = null;

      // Intro: prefix rises, first phrase rolls in, gold line draws, then the
      // repeating cycle takes over seamlessly from the same state.
      const intro = gsap.timeline();
      intro.to(
        prefixInners,
        {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration: 0.95,
          ease: "power4.out",
          stagger: 0.055,
        },
        0.2,
      );
      enterPhrase(intro, phrases[0], 0.45);

      intro.call(
        () => {
          cycle = gsap.timeline({ repeat: -1 });
          let at = 0;
          phrases.forEach((phrase, index) => {
            const next = phrases[(index + 1) % phrases.length];
            exitPhrase(cycle!, phrase, at);
            enterPhrase(cycle!, next, at + ENTER_OFFSET);
            at += ENTER_OFFSET + ENTER_DURATION + HOLD_DURATION;
          });
        },
        undefined,
        0.45 + ENTER_DURATION + HOLD_DURATION,
      );

      return () => {
        cycle?.kill();
        intro.kill();
      };
    },
    { scope: scopeRef },
  );

  return (
    <h1
      ref={scopeRef}
      className="flex w-full flex-col items-center font-display text-[clamp(2.15rem,8.4vw,8.125rem)] leading-[0.95] text-balance"
    >
      <span className="flex flex-wrap items-center justify-center gap-x-[0.24em]">
        {PREFIX.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em]"
          >
            <span className="headline-anim headline-prefix-inner inline-block">
              {word}
            </span>
          </span>
        ))}
      </span>

      <span className="mt-[0.04em] grid w-full items-start justify-items-center">
        {PHRASES.map((words, phraseIndex) => (
          <span
            key={words.join("-")}
            className="headline-phrase col-start-1 row-start-1 flex flex-col items-center"
            style={phraseIndex === 0 ? undefined : { visibility: "hidden" }}
          >
            <span className="flex flex-wrap items-center justify-center gap-x-[0.24em]">
              {words.map((word, wordIndex) => (
                <span
                  key={`${word}-${wordIndex}`}
                  className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em]"
                >
                  <span className="headline-anim headline-gold headline-word-inner inline-block">
                    {word}
                  </span>
                </span>
              ))}
            </span>

            <svg
              viewBox="0 0 320 20"
              fill="none"
              aria-hidden="true"
              className="mt-[0.03em] h-auto w-[clamp(150px,28vw,330px)] overflow-visible"
            >
              <defs>
                <linearGradient
                  id={`headline-underline-${phraseIndex}`}
                  x1="4"
                  y1="10"
                  x2="316"
                  y2="10"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0" stopColor="#E8A82D" stopOpacity="0.2" />
                  <stop offset="0.3" stopColor="#F7C84B" />
                  <stop offset="0.62" stopColor="#FFF1B8" />
                  <stop offset="1" stopColor="#E8A82D" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <path
                className="headline-underline"
                d="M4 11.5C58 3.5 122 17 188 8.5C232 3 276 6.5 316 10.5"
                stroke={`url(#headline-underline-${phraseIndex})`}
                strokeWidth="4.5"
                strokeLinecap="round"
                pathLength={1}
              />
            </svg>
          </span>
        ))}
      </span>
    </h1>
  );
}
