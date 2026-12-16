import axios from "axios";

export interface DrugVerificationResult {
  brandName: string;
  genericName: string;
  nafdacNumber: string;
  manufacturer: string;
  applicant?: string;
  dosageForm: string;
  strength: string;
  status: "VERIFIED" | "INACTIVE" | "EXPIRED" | "NOT_FOUND";
  activeIngredients: string[];
  registryDetails: string;
  category?: string;
  marketingCategory?: string;
  packSize?: string;
  approvedAt?: string;
  expiryDate?: string;
  detailUrl?: string;
  smpcUrl?: string;
  warning?: string;
}

interface NafdacActorEntity {
  id?: unknown;
  name?: unknown;
  country?: unknown;
}

interface NafdacActorProduct {
  registrationNumber?: unknown;
  productId?: unknown;
  productName?: unknown;
  category?: unknown;
  status?: unknown;
  marketingCategory?: unknown;
  applicant?: NafdacActorEntity | unknown;
  manufacturer?: NafdacActorEntity | unknown;
  activeIngredients?: unknown;
  ingredientSynonym?: unknown;
  dosageForm?: unknown;
  route?: unknown;
  strength?: unknown;
  packSize?: unknown;
  composition?: unknown;
  atcCode?: unknown;
  smpcUrl?: unknown;
  approvedAt?: unknown;
  expiresAt?: unknown;
  detailUrl?: unknown;
  dataQualityNote?: unknown;
}

const APIFY_API_TOKEN= process.env.APIFY_API_TOKEN;
const APIFY_ACTOR_ID = "a-g-d/ng-nafdac";
const APIFY_RUN_SYNC_URL = `https://api.apify.com/v2/actors/${APIFY_ACTOR_ID}/run-sync?token=${APIFY_API_TOKEN}`;
const MAX_ACTOR_ITEMS = 20;

export class NafdacVerificationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "NafdacVerificationError";
    this.statusCode = statusCode;
  }
}

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

function asEntityName(value: unknown): string {
  if (value && typeof value === "object" && "name" in value) {
    return asText((value as NafdacActorEntity).name);
  }
  return asText(value);
}

function asSafeHttpsUrl(value: unknown): string | undefined {
  const raw = asText(value);
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

function normalizeRegistrationNumber(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function normalizeAlphanumericNrn(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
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
  const approvedAt = asText(product.approvedAt);
  const expiryDate = asText(product.expiresAt);
  const applicantName = asEntityName(product.applicant);
  const manufacturerName = asEntityName(product.manufacturer);
  const manufacturerCountry =
    product.manufacturer &&
    typeof product.manufacturer === "object" &&
    "country" in product.manufacturer
      ? asText((product.manufacturer as NafdacActorEntity).country)
      : "";

  const manufacturerDisplay = manufacturerName
    ? manufacturerCountry
      ? `${manufacturerName} (${manufacturerCountry})`
      : manufacturerName
    : applicantName
    ? `${applicantName} (Applicant)`
    : "Not listed in the registry";

  const activeIngredients = Array.isArray(product.activeIngredients)
    ? product.activeIngredients.map(asText).filter(Boolean)
    : typeof product.activeIngredients === "string"
    ? product.activeIngredients
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const packSize = asText(product.packSize);
  const marketingCategory = asText(product.marketingCategory);
  const atcCode = asText(product.atcCode);
  const dataQualityNote = asText(product.dataQualityNote);
  const detailUrl = asSafeHttpsUrl(product.detailUrl);
  const smpcUrl = asSafeHttpsUrl(product.smpcUrl);

  const isExpired = /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) && expiryDate < getLagosDate();
  const status: DrugVerificationResult["status"] = isExpired
    ? "EXPIRED"
    : registryStatus === "active"
    ? "VERIFIED"
    : registryStatus === "inactive"
    ? "INACTIVE"
    : "NOT_FOUND";

  const registryDetails = [
    category ? `Category: ${category}` : "",
    marketingCategory ? `Marketing: ${marketingCategory}` : "",
    asText(product.route) ? `Route: ${asText(product.route)}` : "",
    packSize ? `Pack size: ${packSize}` : "",
    atcCode ? `ATC: ${atcCode}` : "",
    asText(product.composition) ? `Composition: ${asText(product.composition)}` : "",
    approvedAt ? `Approved: ${approvedAt}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const warningParts: string[] = [];
  if (category.toLowerCase().includes("veterinary")) {
    warningParts.push("This NAFDAC registration is categorized for Veterinary use, not human consumption.");
  } else if (category.toLowerCase().includes("disinfectant")) {
    warningParts.push("This NAFDAC registration is categorized as a Disinfectant.");
  }

  if (status === "INACTIVE") {
    warningParts.push("The NAFDAC Greenbook lists this registration as inactive.");
  } else if (status === "EXPIRED") {
    warningParts.push("This registration is past its listed Greenbook expiry date.");
  } else if (status === "NOT_FOUND") {
    warningParts.push("This record is not listed as an active registration in the NAFDAC Greenbook.");
  }

  if (dataQualityNote) {
    warningParts.push(`NAFDAC data quality note: ${dataQualityNote}`);
  }

  if (status === "VERIFIED") {
    warningParts.push(
      "An active registry match confirms the NAFDAC Greenbook record only; always inspect physical packaging and tamper seals."
    );
  }

  return {
    brandName: productName,
    genericName:
      activeIngredients.join(", ") ||
      asText(product.ingredientSynonym) ||
      "Active ingredients not listed",
    nafdacNumber: registrationNumber,
    manufacturer: manufacturerDisplay,
    ...(applicantName ? { applicant: applicantName } : {}),
    dosageForm: asText(product.dosageForm) || "Not listed",
    strength: asText(product.strength) || "Not listed",
    status,
    activeIngredients,
    registryDetails:
      registryDetails || "No additional product details were provided by the registry.",
    ...(category ? { category } : {}),
    ...(marketingCategory ? { marketingCategory } : {}),
    ...(packSize ? { packSize } : {}),
    ...(approvedAt ? { approvedAt } : {}),
    ...(expiryDate ? { expiryDate } : {}),
    ...(detailUrl ? { detailUrl } : {}),
    ...(smpcUrl ? { smpcUrl } : {}),
    ...(warningParts.length ? { warning: warningParts.join(" ") } : {}),
  };
}

export async function verifyNafdacDrug(
  nafdacNumberInput: string
): Promise<DrugVerificationResult> {
  const cleanNafdac = normalizeRegistrationNumber(nafdacNumberInput);
  if (!cleanNafdac) {
    throw new NafdacVerificationError("NAFDAC registration number is required.", 400);
  }
  if (cleanNafdac.length > 40 || !/^[A-Z0-9][A-Z0-9/-]*$/.test(cleanNafdac)) {
    throw new NafdacVerificationError("Enter a valid NAFDAC registration number.", 400);
  }

  const apiToken = process.env.APIFY_API_TOKEN;
  if (!apiToken) {
    throw new NafdacVerificationError(
      "NAFDAC verification is not configured. Set APIFY_API_TOKEN on the server.",
      503
    );
  }

  let actorData: unknown;
  try {
    const actorResponse = await axios.post<unknown[]>(
      APIFY_RUN_SYNC_URL,
      {
        category: "",
        status: "",
        registrationNumber: cleanNafdac,
        includeManufacturer: false,
        includeManufacturerCountry: false,
        maxItems: MAX_ACTOR_ITEMS,
        proxyConfiguration: {
          useApifyProxy: false,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        params: {
          clean: true,
          format: "json",
          maxItems: MAX_ACTOR_ITEMS,
          maxTotalChargeUsd: 0.05,
          timeout: 120,
        },
        timeout: 130_000,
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

      if (status === 400) {
        throw new NafdacVerificationError(
          "The NAFDAC lookup request was rejected. Check the registration number format.",
          400
        );
      }
      if (status === 401 || status === 403) {
        throw new NafdacVerificationError(
          "NAFDAC verification could not authenticate with Apify. Check APIFY_API_TOKEN.",
          502
        );
      }
      if (status === 402) {
        throw new NafdacVerificationError(
          "Apify account credit or usage limit reached for NAFDAC verification.",
          402
        );
      }
      if (status === 429) {
        throw new NafdacVerificationError(
          "NAFDAC verification is temporarily rate-limited. Please try again shortly.",
          429
        );
      }
      if (status === 408 || status === 504 || error.code === "ECONNABORTED") {
        throw new NafdacVerificationError(
          "NAFDAC verification took too long. Please try again.",
          504
        );
      }
      throw new NafdacVerificationError(
        "Unable to reach the NAFDAC registry through Apify. Please try again later.",
        502
      );
    }

    console.error("[NAFDAC Apify] Unexpected actor request failure.", error);
    throw new NafdacVerificationError(
      "NAFDAC verification is currently unavailable. Please try again later.",
      500
    );
  }

  if (!Array.isArray(actorData)) {
    throw new NafdacVerificationError(
      "The NAFDAC registry returned an unexpected response.",
      502
    );
  }

  const cleanAlnum = normalizeAlphanumericNrn(cleanNafdac);
  const validProducts = actorData.filter(
    (item): item is NafdacActorProduct => typeof item === "object" && item !== null
  );

  const exactMatches = validProducts
    .filter(
      (item) => normalizeRegistrationNumber(asText(item.registrationNumber)) === cleanNafdac
    )
    .map(parseActorProduct)
    .filter((item): item is DrugVerificationResult => item !== null);

  const matchedProducts =
    exactMatches.length > 0
      ? exactMatches
      : validProducts
          .filter(
            (item) =>
              normalizeAlphanumericNrn(asText(item.registrationNumber)) === cleanAlnum
          )
          .map(parseActorProduct)
          .filter((item): item is DrugVerificationResult => item !== null);

  const drugPriority = matchedProducts.filter((item) =>
    (item.category || "").toLowerCase().includes("drug")
  );
  const pool = drugPriority.length > 0 ? drugPriority : matchedProducts;

  const result =
    pool.find((item) => item.status === "VERIFIED") ||
    pool.find((item) => item.status === "INACTIVE") ||
    pool.find((item) => item.status === "EXPIRED") ||
    pool[0] ||
    null;

  if (!result) {
    return {
      brandName: "No matching NAFDAC record",
      genericName: "No exact registration match found",
      nafdacNumber: cleanNafdac,
      manufacturer: "Not available",
      dosageForm: "Not available",
      strength: "Not available",
      status: "NOT_FOUND",
      activeIngredients: [],
      registryDetails: "No exact match was returned by the NAFDAC Greenbook search.",
      warning:
        "No exact registry match was found. This result alone does not prove that a product is counterfeit; confirm the number with NAFDAC or a licensed pharmacist.",
    };
  }

  if (matchedProducts.length > 1) {
    result.warning = [
      result.warning,
      `This registration number matches ${matchedProducts.length} registry entries; the most relevant entry is shown.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  return result;
}
