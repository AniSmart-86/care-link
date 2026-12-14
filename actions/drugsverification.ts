"use server";

import axios from "axios";
import { getCurrentUser } from "@/lib/auth";

export interface DrugVerificationResult {
  brandName: string;
  genericName: string;
  nafdacNumber: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  status: "VERIFIED" | "INACTIVE" | "EXPIRED" | "NOT_FOUND";
  activeIngredients: string[];
  registryDetails: string;
  expiryDate?: string;
  warning?: string;
}

interface NafdacActorProduct {
  registrationNumber?: unknown;
  productName?: unknown;
  category?: unknown;
  status?: unknown;
  marketingCategory?: unknown;
  manufacturer?: unknown;
  activeIngredients?: unknown;
  dosageForm?: unknown;
  route?: unknown;
  strength?: unknown;
  composition?: unknown;
  expiresAt?: unknown;
  dataQualityNote?: unknown;
}

const NAFDAC_ACTOR_ID = "a-g-d~ng-nafdac";
const MAX_ACTOR_ITEMS = 10;

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

function normalizeRegistrationNumber(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function getLagosDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function parseActorProduct(product: NafdacActorProduct): DrugVerificationResult | null {
  const registrationNumber = asText(product.registrationNumber);
  const productName = asText(product.productName);
  if (!registrationNumber || !productName) return null;

  const category = asText(product.category);
  const registryStatus = asText(product.status).toLowerCase();
  const expiryDate = asText(product.expiresAt);
  const manufacturerValue = product.manufacturer;
  const manufacturer =
    manufacturerValue && typeof manufacturerValue === "object" && "name" in manufacturerValue
      ? asText(manufacturerValue.name)
      : asText(manufacturerValue);
  const activeIngredients = Array.isArray(product.activeIngredients)
    ? product.activeIngredients.map(asText).filter(Boolean)
    : typeof product.activeIngredients === "string"
    ? [product.activeIngredients.trim()].filter(Boolean)
    : [];
  const dataQualityNote = asText(product.dataQualityNote);
  const isExpired = /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) && expiryDate < getLagosDate();
  const status: DrugVerificationResult["status"] =
    !category.toLowerCase().includes("drug")
      ? "NOT_FOUND"
      : isExpired
      ? "EXPIRED"
      : registryStatus === "active"
      ? "VERIFIED"
      : registryStatus === "inactive"
      ? "INACTIVE"
      : "NOT_FOUND";

  const registryDetails = [
    category ? `NAFDAC category: ${category}` : "",
    asText(product.marketingCategory)
      ? `Marketing category: ${asText(product.marketingCategory)}`
      : "",
    asText(product.route) ? `Route: ${asText(product.route)}` : "",
    asText(product.composition) ? `Composition: ${asText(product.composition)}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const warningParts: string[] = [];
  if (status === "INACTIVE") {
    warningParts.push("The NAFDAC Greenbook lists this registration as inactive.");
  } else if (status === "EXPIRED") {
    warningParts.push("This registration is expired or past its listed expiry date.");
  } else if (status === "NOT_FOUND") {
    warningParts.push("This record is not an active drug registration in the NAFDAC Greenbook.");
  }
  if (dataQualityNote) {
    warningParts.push(`NAFDAC data quality note: ${dataQualityNote}`);
  }
  if (status === "VERIFIED") {
    warningParts.push(
      "An active registry match confirms the registration record only; it cannot authenticate the physical package, batch, or contents."
    );
  }

  return {
    brandName: productName,
    genericName: activeIngredients.join(", ") || "Active ingredients not listed",
    nafdacNumber: registrationNumber,
    manufacturer: manufacturer || "Not listed in the registry",
    dosageForm: asText(product.dosageForm) || "Not listed",
    strength: asText(product.strength) || "Not listed",
    status,
    activeIngredients,
    registryDetails: registryDetails || "No additional product details were provided by the registry.",
    ...(expiryDate ? { expiryDate } : {}),
    ...(warningParts.length ? { warning: warningParts.join(" ") } : {}),
  };
}

export async function verifyDrugByNafdac(nafdacNumberInput: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized. Please sign in to verify medication.");

  const cleanNafdac = normalizeRegistrationNumber(nafdacNumberInput);
  if (!cleanNafdac) throw new Error("NAFDAC registration number is required.");
  if (cleanNafdac.length > 40 || !/^[A-Z0-9][A-Z0-9/-]*$/.test(cleanNafdac)) {
    throw new Error("Enter a valid NAFDAC registration number.");
  }

  const apiToken = process.env.APIFY_API_TOKEN;
  if (!apiToken) {
    throw new Error("NAFDAC verification is not configured. Set APIFY_API_TOKEN on the server.");
  }

  let actorData: unknown;
  try {
    const actorResponse = await axios.post<unknown[]>(
      `https://api.apify.com/v2/acts/${NAFDAC_ACTOR_ID}/run-sync-get-dataset-items`,
      {
        category: "drugs",
        registrationNumber: cleanNafdac,
        includeManufacturer: true,
        maxItems: MAX_ACTOR_ITEMS,
      },
      {
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        params: {
          clean: true,
          format: "json",
          limit: MAX_ACTOR_ITEMS,
          maxItems: MAX_ACTOR_ITEMS,
          maxTotalChargeUsd: 0.02,
          timeout: 180,
        },
        timeout: 190_000,
      }
    );
    actorData = actorResponse.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      console.error("[NAFDAC Apify] Actor request failed.", {
        status,
        code: error.code,
      });
      if (status === 401 || status === 403) {
        throw new Error("NAFDAC verification could not authenticate with Apify. Check the server API token.");
      }
      if (status === 429) {
        throw new Error("NAFDAC verification is temporarily rate-limited. Please try again shortly.");
      }
      if (status === 408 || status === 504 || error.code === "ECONNABORTED") {
        throw new Error("NAFDAC verification took too long. Please try again.");
      }
      throw new Error("Unable to reach the NAFDAC registry through Apify. Please try again later.");
    }

    console.error("[NAFDAC Apify] Unexpected actor request failure.");
    throw new Error("NAFDAC verification is currently unavailable. Please try again later.");
  }

  if (!Array.isArray(actorData)) {
    throw new Error("The NAFDAC registry returned an unexpected response.");
  }

  const actorItems: unknown[] = actorData;
  const exactMatches = actorItems
    .filter(
      (item): item is NafdacActorProduct =>
        typeof item === "object" &&
        item !== null &&
        normalizeRegistrationNumber(asText((item as NafdacActorProduct).registrationNumber)) ===
          cleanNafdac
    )
    .map(parseActorProduct)
    .filter((item): item is DrugVerificationResult => item !== null);

  const drugRecords = exactMatches.filter(
    (item) => item.status !== "NOT_FOUND"
  );
  const result =
    drugRecords.find((item) => item.status === "VERIFIED") ||
    drugRecords[0] ||
    exactMatches[0] ||
    null;

  if (!result) {
    return {
      success: true,
      data: {
        brandName: "No matching NAFDAC record",
        genericName: "No exact registration match found",
        nafdacNumber: cleanNafdac,
        manufacturer: "Not available",
        dosageForm: "Not available",
        strength: "Not available",
        status: "NOT_FOUND" as const,
        activeIngredients: [],
        registryDetails: "No exact match was returned by the NAFDAC Greenbook search.",
        warning:
          "No exact registry match was found. This result alone does not prove that a product is counterfeit; confirm the number with NAFDAC or a licensed pharmacist.",
      },
    };
  }

  if (exactMatches.length > 1) {
    result.warning = [
      result.warning,
      `This registration number matches ${exactMatches.length} registry entries; the displayed entry is one of them.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  return { success: true, data: result };
}
