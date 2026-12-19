This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Cloudinary portfolio & client logos

Portfolio images and client logos are discovered automatically on the server, so you never have to edit `app/page.tsx` when adding new work. Just upload files to the root of your Cloudinary account using sequential names:

| What | Naming convention | Example |
| --- | --- | --- |
| Portfolio images | `email-<number>.jpg` | `email-1.jpg`, `email-2.jpg`, … |
| Client logos | `logo-<number>.png` | `logo-1.png`, `logo-2.png`, … |

- Logos are checked for `.png` first (transparent PNGs recommended), then `.webp`, `.jpg`, and `.jpeg`. Portfolio images check `.jpg` first, then `.jpeg`, `.png`, and `.webp`.
- Numbering must be gap-free: discovery (`lib/cloudinary-assets.ts`) checks `1, 2, 3, …` in parallel batches and **stops at the first missing number**. To add more work, keep counting from the next number (e.g. if `email-53.jpg` is the last one, upload `email-54.jpg` next).
- Results are cached for 5 minutes (`revalidate = 300` in `app/page.tsx`), so new uploads appear automatically within ~5 minutes — no redeploy needed.
- The logo marquee is hidden automatically while no `logo-*` files exist.
- Clicking any portfolio image opens a zoomable lightbox (scroll/pinch/buttons/double-click to zoom, drag to pan, arrow keys or swipe to browse, `Esc` to close).

Required environment variable in `.env`:

```bash
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
```

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
