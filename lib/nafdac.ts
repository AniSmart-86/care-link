
export type DrugVerificationStatus =
  | "VERIFIED"
  | "EXPIRED"
  | "WITHDRAWN"
  | "UNKNOWN"
  | "NOT_FOUND"
  | "UNAVAILABLE";

export interface DrugVerificationResult {
  status: DrugVerificationStatus;
  nafdacNumber: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  activeIngredients: string[];
  expiryDate: string;
  detailUrl: string;
  smpcUrl: string;
  registryDetails: string;
  warning: string;
}

export interface DrugVerificationApiResponse {
  success: boolean;
  message?: string;
  data?: DrugVerificationResult;
}