import { unstable_cache } from "next/cache";
import { getCloudinaryCloudName, type CloudinaryAsset } from "./cloudinary";

type AssetSequence = {
  prefix: string;
  extensions: readonly string[];
  max: number;
};

/**
 * Upload conventions on Cloudinary (root folder):
 *   Portfolio : email-1.jpg, email-2.jpg, email-3.jpg, ...
 *   Logos     : logo-1.png,  logo-2.png,  logo-3.png,  ... (transparent PNGs)
 * Numbering must stay gap-free: discovery stops at the first missing number.
 * Logos are checked for .png first; the other formats remain as fallbacks.
 */
export const PORTFOLIO_SEQUENCE: AssetSequence = {
  prefix: "email-",
  extensions: ["jpg", "jpeg", "png", "webp"],
  max: 500,
};

export const LOGO_SEQUENCE: AssetSequence = {
  prefix: "logo-",
  extensions: ["png", "webp", "jpg", "jpeg"],
  max: 100,
};

const BATCH_SIZE = 16;
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_REVALIDATE_SECONDS = 300;

type AssetInfo =
  | { status: "found"; width: number | null; height: number | null }
  | { status: "missing" }
  | { status: "error" };

const MAX_ATTEMPTS = 3;

/**
 * Uses Cloudinary's `fl_getinfo` flag to check whether an asset exists and,
 * if it does, read its natural dimensions in one request.
 *
 * A 404 means "missing" (stop walking the sequence). Network/5xx failures are
 * retried and then reported as "error", never as "missing" — otherwise one
 * hiccup would truncate the portfolio or hide the logo strip and be cached.
 */
async function getAssetInfo(
  cloudName: string,
  publicId: string,
  attempt = 0,
): Promise<AssetInfo> {
  const encodedId = publicId
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const url = `https://res.cloudinary.com/${cloudName}/image/upload/fl_getinfo/${encodedId}`;

  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 404) return { status: "missing" };
    if (!response.ok) {
      throw new Error(`Cloudinary responded with ${response.status}`);
    }

    const data = (await response.json()) as {
      input?: { width?: number; height?: number };
      output?: { width?: number; height?: number };
    };

    return {
      status: "found",
      width: data.input?.width ?? data.output?.width ?? null,
      height: data.input?.height ?? data.output?.height ?? null,
    };
  } catch (error) {
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
      return getAssetInfo(cloudName, publicId, attempt + 1);
    }

    console.error(
      `[cloudinary] Could not inspect "${publicId}":`,
      error instanceof Error ? error.message : error,
    );
    return { status: "error" };
  }
}

async function probeAsset(
  cloudName: string,
  index: number,
  sequence: AssetSequence,
): Promise<CloudinaryAsset | null> {
  for (const extension of sequence.extensions) {
    const publicId = `${sequence.prefix}${index}.${extension}`;
    const info = await getAssetInfo(cloudName, publicId);
    if (info.status === "found") {
      return { publicId, width: info.width, height: info.height };
    }
    if (info.status === "error") {
      throw new Error(`Could not inspect "${publicId}" on Cloudinary`);
    }
  }
  return null;
}

/**
 * Walks `prefix-1`, `prefix-2`, ... in parallel batches and stops at the first
 * number that doesn't exist. Returns every asset before the gap, in order.
 * Throws on transient Cloudinary errors so callers never cache a partial list.
 */
export async function discoverSequence(
  sequence: AssetSequence,
): Promise<CloudinaryAsset[]> {
  const cloudName = getCloudinaryCloudName();
  const assets: CloudinaryAsset[] = [];

  for (let start = 1; start <= sequence.max; start += BATCH_SIZE) {
    const batchSize = Math.min(BATCH_SIZE, sequence.max - start + 1);
    const batch = await Promise.all(
      Array.from({ length: batchSize }, (_, offset) =>
        probeAsset(cloudName, start + offset, sequence),
      ),
    );

    for (let offset = 0; offset < batch.length; offset++) {
      const asset = batch[offset];
      if (!asset) {
        // The first missing number ends the sequence, but a momentary
        // Cloudinary 404 shouldn't truncate everything: re-check it once.
        await new Promise((resolve) => setTimeout(resolve, 180));
        const recheck = await probeAsset(cloudName, start + offset, sequence);
        if (!recheck) return assets;
        assets.push(recheck);
        continue;
      }
      assets.push(asset);
    }
  }

  return assets;
}

/**
 * Runs discovery, and if it comes back empty (a Cloudinary/CDN blip rather
 * than a real empty account) waits briefly and tries one more full pass.
 * Throws when still empty so Next.js never caches the empty failure.
 */
async function discoverOrThrow(
  sequence: AssetSequence,
  label: string,
): Promise<CloudinaryAsset[]> {
  let assets = await discoverSequence(sequence);
  if (assets.length === 0) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    assets = await discoverSequence(sequence);
  }
  if (assets.length === 0) {
    throw new Error(`${label} discovery returned no images`);
  }
  return assets;
}

// The cached functions throw on errors or an empty result, in which case
// Next.js does NOT cache the failure and the next request retries Cloudinary.
const getCachedPortfolioImages = unstable_cache(
  () => discoverOrThrow(PORTFOLIO_SEQUENCE, "Portfolio"),
  ["cloudinary-portfolio-images-v3"],
  { revalidate: CACHE_REVALIDATE_SECONDS },
);

const getCachedLogos = unstable_cache(
  () => discoverOrThrow(LOGO_SEQUENCE, "Logo"),
  ["cloudinary-logos-png-v5"],
  { revalidate: CACHE_REVALIDATE_SECONDS },
);

async function readCached(
  cached: () => Promise<CloudinaryAsset[]>,
  label: string,
): Promise<CloudinaryAsset[]> {
  try {
    return await cached();
  } catch (error) {
    console.error(
      `[cloudinary] Failed to discover ${label}:`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

export function getPortfolioImages(): Promise<CloudinaryAsset[]> {
  return readCached(getCachedPortfolioImages, "portfolio images");
}

export function getLogos(): Promise<CloudinaryAsset[]> {
  return readCached(getCachedLogos, "logos");
}
