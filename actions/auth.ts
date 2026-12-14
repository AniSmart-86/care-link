"use server";

import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import db from "@/lib/prisma";
import {
  checkAccountLockout,
  clearAuthCookie,
  handleFailedLoginAttempt,
  handleSuccessfulLogin,
  hashPassword,
  setAuthCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { getString, getOptionalString } from "@/lib/utils/form";
import { revalidatePath } from "next/cache";

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_RESEND_DELAY_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const CURRENT_TERMS_VERSION = "2026-12-14";

function hashRegistrationOtp(email: string, otp: string) {
  const secret = process.env.EMAIL_OTP_SECRET || process.env.SESSION_SECRET;
  if (!secret) throw new Error("Email verification is not configured.");
  return crypto.createHmac("sha256", secret).update(`${email}:${otp}`).digest("hex");
}

function otpMatches(email: string, otp: string, storedHash: string) {
  const candidate = Buffer.from(hashRegistrationOtp(email, otp), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function isValidHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function requestRegistrationOtpAction(formData: FormData) {
  try {
    const name = getString(formData, "name").trim();
    const email = getString(formData, "email").trim().toLowerCase();
    const password = getString(formData, "password");
    const roleInput = getString(formData, "role").toUpperCase();
    const termsAccepted = getString(formData, "termsAccepted") === "on";
    const phone = getOptionalString(formData, "phone")?.trim() || null;
    const imageUrl = getOptionalString(formData, "imageUrl")?.trim() || null;

    if (!name || name.length > 80) {
      return { success: false, message: "Name must be between 1 and 80 characters." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, message: "Enter a valid email address." };
    }
    if (password.length < 6 || password.length > 128) {
      return { success: false, message: "Password must be between 6 and 128 characters long." };
    }
    if (!termsAccepted) {
      return { success: false, message: "You must accept the Terms and Conditions before registering." };
    }
    if (phone && phone.length > 11) {
      return { success: false, message: "Phone number must be 11 characters or fewer." };
    }

    if (roleInput !== "DOCTOR" && roleInput !== "PATIENT") {
      return { success: false, message: "Select a valid account type." };
    }
    const role: "DOCTOR" | "PATIENT" = roleInput === "DOCTOR" ? "DOCTOR" : "PATIENT";

    if (imageUrl && !isValidHttpsUrl(imageUrl)) {
      return { success: false, message: "Profile image URL must be a valid HTTPS URL." };
    }

    const existingUser = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      return { success: false, message: "An account with this email address already exists." };
    }

    const specialty = getOptionalString(formData, "specialty");
    const experienceStr = getOptionalString(formData, "experience");
    const credentialUrl = getOptionalString(formData, "credentialUrl")?.trim() || null;
    const description = getOptionalString(formData, "description");
    const consultationFeeStr = getOptionalString(formData, "consultationFee");

    const experience = experienceStr ? Number.parseInt(experienceStr, 10) : null;
    const consultationFee = consultationFeeStr ? Number.parseFloat(consultationFeeStr) : 15000;
    if (role === "DOCTOR") {
      if (!specialty || !credentialUrl || !isValidHttpsUrl(credentialUrl)) {
        return { success: false, message: "Doctors must provide a specialty and a valid HTTPS license URL." };
      }
      if (experience === null || !Number.isInteger(experience) || experience < 0 || experience > 100) {
        return { success: false, message: "Enter a valid number of years of experience." };
      }
      if (!Number.isFinite(consultationFee) || consultationFee < 1000) {
        return { success: false, message: "Consultation fee must be at least ₦1,000." };
      }
    }

    const now = new Date();
    await db.pendingRegistration.deleteMany({
      where: { otpExpiresAt: { lte: now } },
    });

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashRegistrationOtp(email, otp);
    const passwordHash = hashPassword(password);
    const existingPending = await db.pendingRegistration.findUnique({
      where: { email },
      select: { sentAt: true },
    });

    if (existingPending && now.getTime() - existingPending.sentAt.getTime() < OTP_RESEND_DELAY_MS) {
      return { success: false, message: "Wait one minute before requesting another verification code." };
    }

    const pendingData = {
      name,
      passwordHash,
      role,
      phone,
      imageUrl: role === "DOCTOR" ? imageUrl : null,
      specialty: role === "DOCTOR" ? specialty : null,
      experience: role === "DOCTOR" ? experience : null,
      consultationFee: role === "DOCTOR" ? consultationFee : null,
      credentialUrl: role === "DOCTOR" ? credentialUrl : null,
      description: role === "DOCTOR" ? description : null,
      otpHash,
      termsAcceptedAt: now,
      termsVersion: CURRENT_TERMS_VERSION,
      otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      sentAt: now,
      attempts: 0,
    } satisfies Prisma.PendingRegistrationUpdateManyMutationInput;

    if (existingPending) {
      const updated = await db.pendingRegistration.updateMany({
        where: {
          email,
          sentAt: { lte: new Date(now.getTime() - OTP_RESEND_DELAY_MS) },
        },
        data: pendingData,
      });
      if (updated.count !== 1) {
        return { success: false, message: "Wait one minute before requesting another verification code." };
      }
    } else {
      try {
        await db.pendingRegistration.create({
          data: { email, ...pendingData },
        });
      } catch (error: unknown) {
        if (isUniqueConstraintError(error)) {
          return { success: false, message: "Wait one minute before requesting another verification code." };
        }
        throw error;
      }
    }

    const emailResult = await sendEmail({
      to: email,
      subject: "Verify your NduLinka account",
      requireDelivery: true,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #d1fae5; border-radius: 12px;">
          <h2 style="color: #059669;">NduLinka Telehealth</h2>
          <h3>Confirm your email address</h3>
          <p>Enter this verification code to complete your registration:</p>
          <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #047857;">${otp}</p>
          <p style="color: #64748b;">This code expires in 10 minutes. If you did not request an account, you can ignore this email.</p>
        </div>
      `,
    });

    if (!emailResult.success) {
      await db.pendingRegistration.deleteMany({
        where: { email, otpHash },
      });
      return {
        success: false,
        message: "We couldn't send the verification email. Check your email service configuration and try again.",
      };
    }

    return {
      success: true,
      message: "A 6-digit verification code was sent to your email address.",
    };
  } catch (error: unknown) {
    console.error("Registration OTP Request Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to send the verification code.",
    };
  }
}

export async function verifyRegistrationOtpAction(formData: FormData) {
  try {
    const email = getString(formData, "email").trim().toLowerCase();
    const otp = getString(formData, "otp").trim();

    if (!/^\d{6}$/.test(otp)) {
      return { success: false, message: "Enter the 6-digit code from your email." };
    }

    const pending = await db.pendingRegistration.findUnique({ where: { email } });
    if (!pending) {
      return { success: false, message: "No pending registration was found. Please start again." };
    }
    if (!pending.termsAcceptedAt || pending.termsVersion !== CURRENT_TERMS_VERSION) {
      return {
        success: false,
        message: "Please restart registration and accept the current Terms and Conditions before verifying.",
      };
    }
    if (pending.otpExpiresAt <= new Date()) {
      return { success: false, message: "This code has expired. Request a new verification code." };
    }
    if (pending.attempts >= MAX_OTP_ATTEMPTS) {
      return { success: false, message: "Too many incorrect attempts. Request a new verification code." };
    }

    if (!otpMatches(email, otp, pending.otpHash)) {
      const attempt = await db.pendingRegistration.updateMany({
        where: { email, attempts: { lt: MAX_OTP_ATTEMPTS }, otpExpiresAt: { gt: new Date() } },
        data: { attempts: { increment: 1 } },
      });
      if (attempt.count === 0) {
        return { success: false, message: "Too many incorrect attempts. Request a new verification code." };
      }
      return {
        success: false,
        message: `Incorrect code. ${MAX_OTP_ATTEMPTS - pending.attempts - 1} attempt(s) remaining.`,
      };
    }

    const result = await db.$transaction(async (tx) => {
      const claimed = await tx.pendingRegistration.deleteMany({
        where: {
          email,
          otpHash: pending.otpHash,
          attempts: { lt: MAX_OTP_ATTEMPTS },
          otpExpiresAt: { gt: new Date() },
        },
      });
      if (claimed.count !== 1) return null;

      return tx.user.create({
        data: {
          name: pending.name,
          email: pending.email,
          phone: pending.phone,
          imageUrl: pending.role === "DOCTOR" ? pending.imageUrl : null,
          password: pending.passwordHash,
          role: pending.role,
          termsAcceptedAt: pending.termsAcceptedAt,
          termsVersion: pending.termsVersion,
          failedLoginAttempts: 0,
          verificationStatus: pending.role === "DOCTOR" ? "PENDING" : "VERIFIED",
          consultationFee: pending.role === "DOCTOR" ? pending.consultationFee ?? 15000 : 0,
          specialty: pending.role === "DOCTOR" ? pending.specialty : null,
          experience: pending.role === "DOCTOR" ? pending.experience : null,
          credentialUrl: pending.role === "DOCTOR" ? pending.credentialUrl : null,
          description: pending.role === "DOCTOR" ? pending.description : null,
          totalEarnings: 0,
          availableBalance: 0,
        },
      });
    });

    if (!result) {
      return { success: false, message: "This code is invalid or has expired. Request a new code." };
    }

    const token = signSessionToken({
      userId: result.id,
      email: result.email,
      role: result.role,
    });
    await setAuthCookie(token);
    revalidatePath("/");

    const doctorComplete = result.role === "DOCTOR" && result.specialty && result.credentialUrl;
    return {
      success: true,
      redirect: result.role === "DOCTOR" ? (doctorComplete ? "/doctor/verification" : "/onboarding") : "/patient",
      message: "Email verified and account created successfully!",
    };
  } catch (error: unknown) {
    console.error("Registration OTP Verification Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to verify your email.",
    };
  }
}

export async function loginAction(formData: FormData) {
  try {
    const email = getString(formData, "email").toLowerCase();
    const password = getString(formData, "password");

    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        success: false,
        message: "Invalid email or password. Please check your credentials.",
      };
    }

    // 1. Check account lockout (4 attempt limit)
    const lockout = checkAccountLockout(user);
    if (lockout.isLocked) {
      return {
        success: false,
        isLocked: true,
        minutesRemaining: lockout.minutesRemaining,
        message: `Account is temporarily locked due to 4 consecutive failed attempts. Please try again in ${lockout.minutesRemaining} minute(s) or reset your password.`,
      };
    }

    // 2. Validate password
    const isPasswordValid = user.password ? verifyPassword(password, user.password) : false;

    if (!isPasswordValid) {
      const attemptResult = await handleFailedLoginAttempt(user);
      if (attemptResult.isLocked) {
        return {
          success: false,
          isLocked: true,
          minutesRemaining: attemptResult.minutesRemaining,
          message: "You have exceeded the maximum 4 failed login attempts. Your account is locked for 15 minutes for your security.",
        };
      }

      return {
        success: false,
        attemptsRemaining: attemptResult.attemptsRemaining,
        message: `Incorrect password. You have ${attemptResult.attemptsRemaining} attempt(s) remaining before account lockout.`,
      };
    }

    // 3. Successful login: reset failed counters
    await handleSuccessfulLogin(user.id);

    // 4. Create and set session
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await setAuthCookie(token);

    revalidatePath("/");
    const redirectUrl =
      user.role === "ADMIN"
        ? "/admin"
        : user.role === "DOCTOR"
        ? user.verificationStatus === "VERIFIED"
          ? "/doctor"
          : "/doctor/verification"
        : user.role === "UNASSIGNED"
        ? "/onboarding"
        : "/patient";

    return {
      success: true,
      redirect: redirectUrl,
      message: "Login successful!",
    };
  } catch (error: unknown) {
    console.error("Login Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "An unexpected error occurred during login.",
    };
  }
}

export async function forgotPasswordAction(formData: FormData) {
  try {
    const email = getString(formData, "email").toLowerCase();

    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        success: true,
        message: "If an account matches that email, a password reset link has been dispatched.",
      };
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: resetExpires,
      },
    });

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?token=${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: "NduLinka Password Reset Request",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #059669;">NduLinka Telehealth</h2>
          <h3>Password Reset Request</h3>
          <p>Hello ${user.name || "User"},</p>
          <p>We received a request to reset your password for your NduLinka account. Click the button below to choose a new password:</p>
          <div style="margin: 25px 0;">
            <a href="${resetUrl}" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Reset My Password
            </a>
          </div>
          <p style="color: #64748b; font-size: 13px;">This link will expire in 1 hour. If you did not make this request, you can safely ignore this email.</p>
          <p style="color: #94a3b8; font-size: 11px; margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
            Link not working? Paste this into your browser: <br/>${resetUrl}
          </p>
        </div>
      `,
    });

    return {
      success: true,
      message: "If an account matches that email, a password reset link has been dispatched.",
      resetUrlPreview: process.env.NODE_ENV !== "production" ? resetUrl : undefined,
    };
  } catch (error: unknown) {
    console.error("Forgot Password Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to process password reset.",
    };
  }
}

export async function resetPasswordAction(formData: FormData) {
  try {
    const token = getString(formData, "token");
    const password = getString(formData, "password");
    const confirmPassword = getString(formData, "confirmPassword");

    if (password.length < 6) {
      return { success: false, message: "Password must be at least 6 characters long." };
    }

    if (password !== confirmPassword) {
      return { success: false, message: "Passwords do not match." };
    }

    const user = await db.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gte: new Date() },
      },
    });

    if (!user) {
      return { success: false, message: "Invalid or expired password reset token. Please request a new one." };
    }

    const hashedPassword = hashPassword(password);

    await db.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    return {
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
    };
  } catch (error: unknown) {
    console.error("Reset Password Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to update password.",
    };
  }
}

export async function logoutAction() {
  await clearAuthCookie();
  revalidatePath("/");
  return { success: true };
}
