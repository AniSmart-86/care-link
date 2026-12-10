import { NextRequest, NextResponse } from "next/server";
import { CloudinaryConfigError, uploadToCloudinary } from "@/lib/cloudinary";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageSize = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No profile image provided." },
        { status: 400 }
      );
    }

    if (!allowedImageTypes.has(file.type)) {
      return NextResponse.json(
        { success: false, message: "Profile images must be JPG, PNG, or WebP." },
        { status: 400 }
      );
    }

    if (file.size > maxImageSize) {
      return NextResponse.json(
        { success: false, message: "Profile images must be 5MB or smaller." },
        { status: 400 }
      );
    }

    const upload = await uploadToCloudinary(file, "ndulinka/doctor-profiles", "image");
    return NextResponse.json({ success: true, ...upload });
  } catch (error: unknown) {
    if (error instanceof CloudinaryConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 503 }
      );
    }

    console.error("[Profile Image Upload Error]:", error);
    const message = error instanceof Error ? error.message : "Error uploading profile image.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
