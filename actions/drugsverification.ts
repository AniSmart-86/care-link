"use server";

import { getCurrentUser } from "@/lib/auth";
import { verifyNafdacDrug } from "@/lib/nafdac";

export async function verifyDrugByNafdac(nafdacNumberInput: string) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized. Please sign in to verify medication.");
  }

  const data = await verifyNafdacDrug(nafdacNumberInput);
  return { success: true, data };
}
