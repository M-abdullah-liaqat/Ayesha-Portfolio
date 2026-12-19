import { getLogos, getPortfolioImages } from "@/lib/cloudinary-assets";
import { LogoMarquee } from "./components/moving-cards";
import { PortfolioGallery } from "./components/portfolio-gallery";
import { RotatingHeadline } from "./components/rotating-headline";
import { HeroGrid } from "./components/hero-grid";
import { SiteFooter } from "./components/site-footer";

// Re-check Cloudinary every 5 minutes so new uploads appear automatically.
export const revalidate = 300;

export default async function Page() {
  const [portfolioImages, logos] = await Promise.all([
    getPortfolioImages(),
    getLogos(),
  ]);

  return (
    <>
      <main
        id="top"
        className="relative mx-auto w-full max-w-[1532px] overflow-x-clip px-4 pb-4 text-white sm:px-6 lg:px-8"
      >
        <header className="relative isolate flex flex-col items-center gap-8 pt-12 pb-8 text-center font-display sm:gap-7 sm:pt-16 sm:pb-14">
          <HeroGrid />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <p className="text-2xl tracking-wide sm:text-3xl lg:text-4xl">
              Ayesha Liaqat
            </p>
          </div>
          <div className="relative z-10 w-full pt-8">
            <RotatingHeadline />
          </div>
          {logos.length > 0 && (
            <div className="relative z-10 mt-2 w-full overflow-hidden  sm:py-5">
              <LogoMarquee logos={logos} speed="slow" />
            </div>
          )}
        </header>


        <section aria-label="Portfolio" className="relative z-10 mt-3 sm:mt-5">
          <PortfolioGallery images={portfolioImages} />
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
