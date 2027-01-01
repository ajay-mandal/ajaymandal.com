This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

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

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Editing content

Every page's text, the posts and the projects are files in `content/` and `blog-posts/`. Edit them by hand, or run `npm run dev` and open [http://localhost:3000/keystatic](http://localhost:3000/keystatic). Keystatic saves to the same files; commit and push them to publish. A page you just created can 404 once in development; refresh it.

### Editing on the live site

`/keystatic` is a 404 in production until it is connected to GitHub:

1. Run `NEXT_PUBLIC_KEYSTATIC_STORAGE=github npm run dev` and open [http://127.0.0.1:3000/keystatic](http://127.0.0.1:3000/keystatic). Follow the setup: enter `https://www.ajaymandal.com` as the deployed URL, create the GitHub App, and install it on this repository only. Keystatic writes four values to `.env` (gitignored).
2. In Vercel, add those four values and `NEXT_PUBLIC_KEYSTATIC_STORAGE=github` to the Production environment. If the variable is set but a secret is missing, the build fails.
3. Redeploy and sign in at `https://www.ajaymandal.com/keystatic`. Only GitHub accounts with write access to the repository can save.

Saving there commits to the branch picked in Keystatic (`development` by default), so the change goes live with the next `development` to `production` release.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
