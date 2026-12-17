export const PLATFORM_FEE_RATE = 0.05; // 5% platform fee on doctor withdrawals

export function formatNaira(amount: number | null | undefined): string {
  const val = Number(amount || 0);
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);
}

export function calculateWithdrawalBreakdown(requestedAmount: number) {
  const safeAmount = Math.max(0, Number(requestedAmount) || 0);
  const platformFee = Math.round(safeAmount * PLATFORM_FEE_RATE * 100) / 100;
  const netAmount = Math.round((safeAmount - platformFee) * 100) / 100;
  return {
    requestedAmount: safeAmount,
    platformFee,
    netAmount,
    feePercentage: 5,
  };
}

export interface DoctorSummary {
  id: string;
  name: string | null;
  email: string;
  phone?: string | null;
  imageUrl?: string | null;
  specialty: string | null;
  experience: number | null;
  credentialUrl: string | null;
  description: string | null;
  consultationFee?: number | null;
  totalEarnings?: number | null;
  availableBalance?: number | null;
  verificationStatus?: string | null;
  verificationRejectionReason?: string | null;
  averageRating?: number | null;
  reviewCount?: number;
  doctorReviews?: {
    id: string;
    rating: number;
    comment: string;
    createdAt: Date | string;
  }[];
  createdAt: Date | string;
  updatedAt?: Date | string;
  doctorAppointments?: { id: string; status: string; amountPaid: number | null }[];
}

export interface PatientSummary {
  id: string;
  name: string | null;
  email: string;
  phone?: string | null;
  createdAt: Date | string;
  patientAppointments?: { id: string; status: string; amountPaid: number | null; createdAt: Date | string }[];
}

export interface TransactionRecord {
  id: string;
  amount: number;
  type: string;
  reference?: string | null;
  description: string | null;
  createdAt: Date | string;
}

export interface WithdrawalRecord {
  id: string;
  doctorId?: string;
  requestedAmount: number;
  platformFee: number;
  netAmount: number;
  status: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  createdAt: Date | string;
  doctor?: {
    id: string;
    name: string | null;
    email: string;
    specialty?: string | null;
  } | null;
}

export interface AppointmentRecord {
  id: string;
  patientId?: string;
  doctorId?: string;
  startTime: Date | string;
  endTime: Date | string;
  status: string;
  isPaid?: boolean;
  amountPaid?: number | null;
  paymentReference?: string | null;
  videoSessionId?: string | null;
  videoSessionToken?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  cancelledAt?: Date | string | null;
  refundStatus?: string;
  refundUpdatedAt?: Date | string | null;
  patientDescription?: string | null;
  notes?: string | null;
  createdAt?: Date | string;
  patient?: {
    id?: string;
    name: string | null;
    email: string;
    phone?: string | null;
    imageUrl?: string | null;
  } | null;
  doctor?: {
    id: string;
    name: string | null;
    email: string;
    imageUrl?: string | null;
    specialty: string | null;
    consultationFee?: number | null;
  } | null;
  review?: {
    id: string;
    rating: number;
    comment: string;
  } | null;
}

export interface DaySlot {
  startTime: Date | string;
  endTime: Date | string;
  formatted: string;
  day: string;
}

export interface DaySlots {
  date: string;
  displayDate: string;
  slots: DaySlot[];
}


