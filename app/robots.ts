import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://ndulinka.com").replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/doctors", "/doctors/*", "/pricing", "/sign-in", "/sign-up"],
        disallow: [
          "/admin",
          "/admin/*",
          "/doctor",
          "/doctor/*",
          "/patient",
          "/patient/*",
          "/video-call",
          "/payment",
          "/onboarding",
          "/forgot-password",
          "/reset-password",
          "/api/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
