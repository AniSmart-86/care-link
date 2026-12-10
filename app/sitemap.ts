import type { MetadataRoute } from "next";
import db from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://ndulinka.com").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/doctors`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/sign-in`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sign-up`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  let specialtyRoutes: MetadataRoute.Sitemap = [];
  let doctorRoutes: MetadataRoute.Sitemap = [];

  try {
    const verifiedDoctors = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
        specialty: { not: null },
      },
      select: {
        id: true,
        specialty: true,
        updatedAt: true,
      },
    });

    const activeSpecialties = Array.from(
      new Set(
        verifiedDoctors
          .map((doc) => doc.specialty?.trim())
          .filter((spec): spec is string => Boolean(spec))
      )
    );

    specialtyRoutes = activeSpecialties.map((specialty) => ({
      url: `${baseUrl}/doctors/${encodeURIComponent(specialty)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    doctorRoutes = verifiedDoctors
      .filter((doc): doc is { id: string; specialty: string; updatedAt: Date } => Boolean(doc.specialty))
      .map((doc) => ({
        url: `${baseUrl}/doctors/${encodeURIComponent(doc.specialty)}/${doc.id}`,
        lastModified: doc.updatedAt || now,
        changeFrequency: "weekly",
        priority: 0.7,
      }));
  } catch (err) {
    console.warn("[Sitemap] Could not query verified doctors dynamically:", err);
  }

  return [...staticRoutes, ...specialtyRoutes, ...doctorRoutes];
}
