"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { calculateWithdrawalBreakdown, formatNaira } from "@/lib/types";
import { getString } from "@/lib/utils/form";
import type { Prisma } from "@/lib/generated/prisma";
import { revalidatePath } from "next/cache";

export async function requestWithdrawalAction(formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "DOCTOR") {
      return { success: false, message: "Unauthorized. Only doctors can request withdrawals." };
    }

    const amountStr = getString(formData, "amount");
    const bankName = getString(formData, "bankName");
    const accountNumber = getString(formData, "accountNumber");
    const accountName = getString(formData, "accountName");

    const requestedAmount = Number.parseFloat(amountStr);
    if (!Number.isFinite(requestedAmount) || requestedAmount < 1000) {
      return { success: false, message: "Minimum withdrawal amount is ₦1,000." };
    }

    const availableBalance = Number(user.availableBalance || 0);
    if (requestedAmount > availableBalance) {
      return {
        success: false,
        message: `Insufficient available balance. You currently have ${formatNaira(availableBalance)} available.`,
      };
    }

    const breakdown = calculateWithdrawalBreakdown(requestedAmount);

    const withdrawal = await db.$transaction(async (tx: Prisma.TransactionClient) => {
      // Deduct gross requested amount from doctor's available balance
      await tx.user.update({
        where: { id: user.id },
        data: { availableBalance: { decrement: breakdown.requestedAmount } },
      });

      // Create Withdrawal Request record
      const record = await tx.withdrawalRequest.create({
        data: {
          doctorId: user.id,
          requestedAmount: breakdown.requestedAmount,
          platformFee: breakdown.platformFee,
          netAmount: breakdown.netAmount,
          status: "PENDING",
          bankName,
          accountNumber,
          accountName,
        },
      });

      // Log Financial Transactions
      if (tx.financialTransaction) {
        await tx.financialTransaction.createMany({
          data: [
            {
              userId: user.id,
              amount: -breakdown.requestedAmount,
              type: "WITHDRAWAL",
              reference: record.id,
              description: `Withdrawal request to ${bankName} (${accountNumber}) — Net: ${formatNaira(
                breakdown.netAmount
              )} after 5% fee (${formatNaira(breakdown.platformFee)})`,
            },
          ],
        });
      }

      return record;
    });

    // Notify Doctor via Resend
    if (user.email) {
      await sendEmail({
        to: user.email,
        subject: `Withdrawal Request Submitted — Net Payout ${formatNaira(breakdown.netAmount)}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
            <h2 style="color: #059669;">NduLinka Telehealth</h2>
            <h3>Withdrawal Request Confirmation</h3>
            <p>Hello Dr. ${user.name || "Physician"},</p>
            <p>Your withdrawal request has been received and queued for processing:</p>
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 16px 0;">
              <p style="margin: 5px 0;"><strong>Requested Amount:</strong> ${formatNaira(breakdown.requestedAmount)}</p>
              <p style="margin: 5px 0;"><strong>Platform Fee (5% deducted):</strong> -${formatNaira(breakdown.platformFee)}</p>
              <p style="margin: 5px 0; color: #059669; font-size: 16px;"><strong>Net Payout You Will Receive:</strong> ${formatNaira(breakdown.netAmount)}</p>
              <hr style="border: none; border-top: 1px solid #cbd5e1; margin: 10px 0;" />
              <p style="margin: 5px 0;"><strong>Bank:</strong> ${bankName}</p>
              <p style="margin: 5px 0;"><strong>Account Number:</strong> ${accountNumber}</p>
              <p style="margin: 5px 0;"><strong>Account Name:</strong> ${accountName}</p>
            </div>
            <p style="font-size: 12px; color: #64748b;">Our administration team processes payout disbursements within 24 hours.</p>
          </div>
        `,
      });
    }

    revalidatePath("/doctor");
    revalidatePath("/admin");

    return {
      success: true,
      withdrawal,
      breakdown,
      message: `Withdrawal submitted! You will receive ${formatNaira(breakdown.netAmount)} after the 5% platform fee.`,
    };
  } catch (error: unknown) {
    console.error("Withdrawal Request Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to process withdrawal request.",
    };
  }
}
