import { NextRequest, NextResponse } from "next/server";
import { CloudinaryConfigError, uploadToCloudinary } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No certificate file provided." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, message: "Certificate file must be 10MB or smaller." },
        { status: 400 }
      );
    }

    const upload = await uploadToCloudinary(file, "ndulinka/certificates", "auto");

    return NextResponse.json({
      success: true,
      ...upload,
    });
  } catch (error: unknown) {
    if (error instanceof CloudinaryConfigError) {
      return NextResponse.json(
        { success: false, needsConfig: true, message: error.message },
        { status: 503 }
      );
    }

    console.error("[Cloudinary Upload Error]:", error);
    const message = error instanceof Error ? error.message : "Error uploading certificate.";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
