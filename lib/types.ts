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
