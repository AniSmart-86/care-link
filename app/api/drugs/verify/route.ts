
import { NextRequest, NextResponse } from "next/server";
import type {
  DrugVerificationResult,
  DrugVerificationStatus,
} from "@/lib/nafdac";

const GREENBOOK_URL = "https://greenbook.nafdac.gov.ng/";

const PAGE_SIZE = 1000;
const MAX_PAGES = 15;
const REQUEST_TIMEOUT = 25000;

type GreenbookRow = unknown[] | Record<string, unknown>;

type GreenbookResponse = {
  data?: GreenbookRow[];
  aaData?: GreenbookRow[];
  recordsTotal?: number;
  recordsFiltered?: number;
  error?: string;
};

const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

/* -----------------------------------------
   NORMALIZATION AND TEXT HELPERS
------------------------------------------ */

function normalize(value: unknown): string {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function cleanText(value: unknown): string {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") return "";

  return String(value)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#0*39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function getObject(
  value: unknown
): Record<string, unknown> {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

/**
 * Reads a direct property from the Greenbook response.
 */
function getNestedText(
  row: GreenbookRow,
  property: string,
  nestedProperty?: string
): string {
  const record = getObject(row);
  const value = record[property];

  if (nestedProperty) {
    return cleanText(
      getObject(value)[nestedProperty]
    );
  }

  return cleanText(value);
}

/**
 * Supports both array-based DataTables records
 * and object-based records.
 */
function getCell(
  row: GreenbookRow,
  aliases: string[],
  index: number
): unknown {
  if (Array.isArray(row)) {
    return row[index];
  }

  const keys = aliases.map(normalize);

  for (const [key, value] of Object.entries(row)) {
    if (keys.includes(normalize(key))) {
      return value;
    }
  }

  return undefined;
}

/* -----------------------------------------
   PRODUCT FIELD EXTRACTION
------------------------------------------ */

function getRegistrationNumber(
  row: GreenbookRow
): string {
  return cleanText(
    getCell(
      row,
      [
        "NAFDAC",
        "NRN",
        "registration_number",
        "registrationNumber",
      ],
      5
    )
  );
}

function getProductName(row: GreenbookRow): string {
  return cleanText(
    getCell(
      row,
      ["product_name", "Product Name", "productName"],
      0
    )
  );
}

function getStatusText(row: GreenbookRow): string {
  return cleanText(
    getCell(
      row,
      ["status", "Status", "registration_status"],
      11
    )
  );
}

function getIngredients(row: GreenbookRow): string[] {
  const ingredientName =
    getNestedText(row, "ingredient", "ingredient_name") ||
    getNestedText(row, "ingredient_name") ||
    cleanText(
      getCell(
        row,
        [
          "Active Ingredients",
          "active_ingredients",
          "ingredients",
        ],
        1
      )
    );

  return ingredientName
    .split(/\s*;\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getProductDetailUrl(row: GreenbookRow): string {
  const productId = getNestedText(row, "product_id");

  if (!productId) {
    return GREENBOOK_URL;
  }

  return new URL(
    `products/details/${encodeURIComponent(productId)}`,
    GREENBOOK_URL
  ).toString();
}

/* -----------------------------------------
   REGISTRATION STATUS
------------------------------------------ */

function isExpiryDatePassed(expiryDate: string): boolean {
  if (!expiryDate) return false;

  // Greenbook uses YYYY-MM-DD.
  const expiry = new Date(`${expiryDate}T23:59:59.999Z`);

  if (Number.isNaN(expiry.getTime())) {
    return false;
  }

  return expiry.getTime() < Date.now();
}

function mapStatus(
  statusValue: unknown,
  expiryDate: string
): DrugVerificationStatus {
  const status = cleanText(statusValue).toLowerCase();

  if (status.includes("withdrawn")) {
    return "WITHDRAWN";
  }

  if (status.includes("expired")) {
    return "EXPIRED";
  }

  // An expired listed date must not be presented
  // as a currently verified registration.
  if (isExpiryDatePassed(expiryDate)) {
    return "EXPIRED";
  }

  if (
    status === "active" ||
    status === "registered" ||
    status === "valid"
  ) {
    return "VERIFIED";
  }

  // Includes "Ongoing Renewal".
  return "UNKNOWN";
}

/* -----------------------------------------
   MAP GREENBOOK PRODUCT
------------------------------------------ */

function mapProduct(
  row: GreenbookRow
): DrugVerificationResult {
  const nafdacNumber = getRegistrationNumber(row);
  const brandName = getProductName(row);
  const statusText = getStatusText(row);

  // Nested Greenbook fields.
  const genericName =
    getNestedText(row, "ingredient", "ingredient_name") ||
    getNestedText(row, "ingredient_name");

  const dosageForm =
    getNestedText(row, "form", "name") ||
    getNestedText(row, "form_name");

  const routeOfAdministration =
    getNestedText(row, "route", "name") ||
    getNestedText(row, "route_name");

  const applicant =
    getNestedText(row, "applicant", "name") ||
    getNestedText(row, "applicant_name");

  const category =
    getNestedText(row, "product_category", "name") ||
    getNestedText(row, "category_name");

  // Direct Greenbook fields.
  const strength = getNestedText(row, "strength");
  const approvalDate = getNestedText(row, "approval_date");
  const expiryDate = getNestedText(row, "expiry_date");
  const composition = getNestedText(row, "composition");
  const packSize = getNestedText(row, "pack_size");

  const productDescription = getNestedText(
    row,
    "product_description"
  );

  const smpcUrl = getNestedText(row, "smpc");

  const marketingCategoryId = getNestedText(
    row,
    "marketing_category_id"
  );

  const status = mapStatus(statusText, expiryDate);

  let warning =
    "The product record was found in the NAFDAC Greenbook. Compare the product name, ingredients, strength and registration number with the physical medicine pack.";

  if (status === "WITHDRAWN") {
    warning =
      "This product is listed in the NAFDAC Greenbook as withdrawn. Do not treat it as currently registered.";
  } else if (status === "EXPIRED") {
    warning =
      `The product's listed expiry date is ${expiryDate || "past its validity period"}. The Greenbook status is "${statusText}". Its current registration validity must be confirmed directly with NAFDAC.`;
  } else if (status === "UNKNOWN") {
    warning =
      `The product was found, but its Greenbook status is "${statusText}". Current registration validity could not be confirmed. Check directly with NAFDAC.`;
  }

  // The search record provides manufacturer_id,
  // but not the manufacturer's actual name.
  // Do not display an ID as a manufacturer's name.
  const manufacturer = "";

  return {
    status,
    nafdacNumber,
    brandName: brandName || "Product name unavailable",
    genericName,
    manufacturer,
    dosageForm,
    strength,
    activeIngredients: getIngredients(row),
    expiryDate,
    detailUrl: getProductDetailUrl(row),
    smpcUrl,

    registryDetails: [
      category ? `Product category: ${category}` : "",
      applicant ? `Applicant: ${applicant}` : "",
      approvalDate ? `Approval date: ${approvalDate}` : "",
      expiryDate ? `Listed expiry date: ${expiryDate}` : "",
      routeOfAdministration
        ? `Route of administration: ${routeOfAdministration}`
        : "",
      packSize ? `Pack size: ${packSize}` : "",
      productDescription
        ? `Product description: ${productDescription}`
        : "",
      composition ? `Composition: ${composition}` : "",
      marketingCategoryId
        ? `Marketing category ID: ${marketingCategoryId}`
        : "",
      statusText ? `Greenbook status: ${statusText}` : "",
    ]
      .filter(Boolean)
      .join(" | "),

    warning,
  };
}

/* -----------------------------------------
   FETCH NAFDAC GREENBOOK
------------------------------------------ */

async function fetchGreenbookPage(
  start: number,
  searchTerm = "",
  draw = 1
): Promise<GreenbookResponse> {
  const params = new URLSearchParams();

  params.set("draw", String(draw));
  params.set("start", String(start));
  params.set("length", String(PAGE_SIZE));
  params.set("search[value]", searchTerm);
  params.set("search[regex]", "false");

  const url = `${GREENBOOK_URL}?${params.toString()}`;

  console.log("NAFDAC Greenbook request:", url);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json, text/javascript, */*; q=0.01",
      "X-Requested-With": "XMLHttpRequest",
      Referer: GREENBOOK_URL,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `NAFDAC Greenbook returned HTTP ${response.status}: ${responseText.slice(0, 300)}`
    );
  }

  let result: GreenbookResponse;

  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      `NAFDAC Greenbook did not return JSON. Response: ${responseText.slice(0, 300)}`
    );
  }

  if (result.error) {
    throw new Error(
      `NAFDAC Greenbook error: ${result.error}`
    );
  }

  return result;
}

/* -----------------------------------------
   GET GREENBOOK ROWS
------------------------------------------ */

function getRows(
  result: GreenbookResponse
): GreenbookRow[] {
  if (Array.isArray(result.data)) {
    return result.data;
  }

  if (Array.isArray(result.aaData)) {
    return result.aaData;
  }

  return [];
}

/* -----------------------------------------
   FIND PRODUCT BY NAFDAC NUMBER
------------------------------------------ */

async function findProduct(
  nafdacNumber: string
): Promise<GreenbookRow | null> {
  const target = normalize(nafdacNumber);

  // First, use the Greenbook search functionality.
  const searchResult = await fetchGreenbookPage(
    0,
    nafdacNumber,
    1
  );

  const searchRows = getRows(searchResult);

  const exactSearchMatch = searchRows.find(
    (row) =>
      normalize(getRegistrationNumber(row)) === target
  );

  if (exactSearchMatch) {
    console.log("NAFDAC exact search match found.");

    return exactSearchMatch;
  }

  console.log(
    "No exact match in filtered search. Checking paginated records..."
  );

  // Fallback: search through the Greenbook records.
  for (let page = 0; page < MAX_PAGES; page++) {
    if (page > 0) {
      await delay(1000);
    }

    const result = await fetchGreenbookPage(
      page * PAGE_SIZE,
      "",
      page + 2
    );

    const rows = getRows(result);

    console.log(
      `Greenbook page ${page + 1}: ${rows.length} records returned`
    );

    const match = rows.find(
      (row) =>
        normalize(getRegistrationNumber(row)) === target
    );

    if (match) {
      console.log("NAFDAC product found in paginated records.");
      return match;
    }

    if (rows.length < PAGE_SIZE) {
      break;
    }

    const total = result.recordsTotal;

    if (
      typeof total === "number" &&
      (page + 1) * PAGE_SIZE >= total
    ) {
      break;
    }
  }

  return null;
}

/* -----------------------------------------
   API POST HANDLER
------------------------------------------ */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const nafdacNumber = String(
      body?.nafdacNumber ?? ""
    ).trim();

    if (!nafdacNumber) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a NAFDAC registration number.",
        },
        { status: 400 }
      );
    }

    console.log(
      "NAFDAC Greenbook lookup:",
      nafdacNumber
    );

    const product = await findProduct(nafdacNumber);

    if (!product) {
      const data: DrugVerificationResult = {
        status: "NOT_FOUND",
        nafdacNumber,
        brandName: "No matching product found",
        genericName: "",
        manufacturer: "",
        dosageForm: "",
        strength: "",
        activeIngredients: [],
        expiryDate: "",
        detailUrl: GREENBOOK_URL,
        smpcUrl: "",
        registryDetails:
          "No exact registration-number match was found in the records returned by the NAFDAC Greenbook.",
        warning:
          "No matching record was returned. This does not prove that the medicine is counterfeit. Check the registration number and product directly on the official NAFDAC Greenbook.",
      };

      return NextResponse.json({
        success: true,
        message: data.warning,
        data,
      });
    }

    const data = mapProduct(product);

    console.log("NAFDAC product result:", {
      nafdacNumber: data.nafdacNumber,
      brandName: data.brandName,
      genericName: data.genericName,
      dosageForm: data.dosageForm,
      strength: data.strength,
      activeIngredients: data.activeIngredients,
      expiryDate: data.expiryDate,
      status: data.status,
      detailUrl: data.detailUrl,
      smpcUrl: data.smpcUrl,
    });

    return NextResponse.json({
      success: true,
      message: "Product record found in the NAFDAC Greenbook.",
      data,
    });
  } catch (error) {
    console.error(
      "NAFDAC Greenbook verification error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to the NAFDAC Greenbook. Please try again.",
      },
      { status: 502 }
    );
  }
}
