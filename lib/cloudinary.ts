export class CloudinaryConfigError extends Error {
  constructor() {
    super("Cloudinary upload is not configured.");
    this.name = "CloudinaryConfigError";
  }
}

interface CloudinaryResponse {
  secure_url?: string;
  public_id?: string;
  format?: string;
  error?: { message?: string };
}

export async function uploadToCloudinary(
  file: File,
  folder: string,
  resourceType: "auto" | "image"
) {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY || process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || (!(apiKey && apiSecret) && !uploadPreset)) {
    throw new CloudinaryConfigError();
  }

  const uploadForm = new FormData();
  uploadForm.append("file", file);
  uploadForm.append("folder", folder);

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = await crypto.subtle.digest(
      "SHA-1",
      new TextEncoder().encode(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    );
    const signatureHex = Array.from(new Uint8Array(signature))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    uploadForm.append("api_key", apiKey);
    uploadForm.append("timestamp", timestamp);
    uploadForm.append("signature", signatureHex);
  } else if (uploadPreset) {
    uploadForm.append("upload_preset", uploadPreset);
  } else {
    throw new CloudinaryConfigError();
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    { method: "POST", body: uploadForm }
  );
  const data = (await response.json()) as CloudinaryResponse;

  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Cloudinary upload failed.");
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    format: data.format,
  };
}
