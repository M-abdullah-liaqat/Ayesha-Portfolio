import { FaFacebookSquare, FaLinkedin } from "react-icons/fa";
import { CopyEmailButton } from "./copy-email-button";

const EMAIL = "ayeshaliaqat.designer@gmail.com";

const SOCIALS = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=100090534010476",
    Icon: FaFacebookSquare,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ayesha-liaqat/",
    Icon: FaLinkedin,
  },
];

/**
 * Geometric monogram inspired by the reference artwork: a flag-like "A" with
 * a rounded shoulder, a hollow counter and a slanted foot.
 */
function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 316 400"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M0 400 L0 30 Q0 0 30 0 L222 98 Q250 110 274 116 Q316 126 316 172 L316 280 L244 280 L244 220 L61 225 L61 375 Z M61 81 L244 130 L244 185 L61 178 Z"
      />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative  w-full overflow-hidden text-white">
      {/* Top hairline + ambient gold glows */}


      <div className="relative mx-auto flex w-full max-w-[1532px] flex-col items-center px-5 pt-20 pb-8 text-center sm:px-8 sm:pt-28">
        <h2 className="mt-5 flex flex-col items-center text-balance font-display text-[clamp(1.85rem,5.2vw,4.75rem)] leading-[1.05] tracking-wide">
          <span>Interested in working together?</span>
          <span className="headline-gold inline-block pr-[0.08em] pb-[0.08em]">
            Let&apos;s Get started
          </span>
        </h2>

        <div className="mt-9 sm:mt-10">
          <CopyEmailButton email={EMAIL} />
        </div>

        {/* Say Hi socials */}
        <div className="mt-10 flex items-center gap-4 sm:mt-12 sm:gap-5">
          <span className="font-display text-2xl tracking-wide sm:text-3xl">
            Say Hi
          </span>
          <span aria-hidden="true" className="h-6 w-px bg-white/15" />
          <div className="flex items-center gap-1">
            {SOCIALS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="rounded-xl p-2.5 text-[#E8A82D] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E8A82D]/10 hover:text-[#F7C84B] focus-visible:ring-2 focus-visible:ring-[#F7C84B] focus-visible:outline-none"
              >
                <Icon size={40} className="h-9 w-9 sm:h-10 sm:w-10" />
              </a>
            ))}
          </div>
        </div>
      
        <div className="mt-12 flex w-full flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/85 sm:mt-16 sm:flex-row sm:text-sm">
          <p>
            © {new Date().getFullYear()} Ayesha Liaqat. All Rights Reserved.
          </p>
          <div className="flex items-center gap-5">
            <a
              href="#top"
              className="inline-flex items-center gap-1 text-white/55 transition-colors duration-300 hover:text-[#F7C84B] focus-visible:ring-2 focus-visible:ring-[#F7C84B] focus-visible:outline-none"
            >
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
