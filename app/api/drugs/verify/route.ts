import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { NafdacVerificationError, verifyNafdacDrug } from "@/lib/nafdac";

export const maxDuration = 120;

async function handleVerification(nafdacNumber: string) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Please sign in to verify medication." },
      { status: 401 }
    );
  }

  try {
    const data = await verifyNafdacDrug(nafdacNumber);
    return NextResponse.json({ success: true, data });
  } catch (error: unknown) {
    if (error instanceof NafdacVerificationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "NAFDAC verification failed unexpectedly.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  let body: { nafdacNumber?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const nafdacNumber =
    typeof body?.nafdacNumber === "string" ? body.nafdacNumber : "";

  return handleVerification(nafdacNumber);
}

export async function GET(req: NextRequest) {
  const nafdacNumber = req.nextUrl.searchParams.get("nafdacNumber") || "";
  return handleVerification(nafdacNumber);
}
