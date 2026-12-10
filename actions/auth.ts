"use server";

import crypto from "crypto";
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

export async function registerAction(formData: FormData) {
  try {
    const name = getString(formData, "name");
    const email = getString(formData, "email").toLowerCase();
    const password = getString(formData, "password");
    const roleInput = getString(formData, "role").toUpperCase();
    const phone = getOptionalString(formData, "phone");
    const imageUrl = getOptionalString(formData, "imageUrl");

    if (imageUrl) {
      try {
        if (new URL(imageUrl).protocol !== "https:") throw new Error();
      } catch {
        return { success: false, message: "Profile image URL must be a valid HTTPS URL." };
      }
    }

    if (password.length < 6) {
      return { success: false, message: "Password must be at least 6 characters long." };
    }

    const role = roleInput === "DOCTOR" ? "DOCTOR" : "PATIENT";

    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, message: "An account with this email address already exists." };
    }

    const hashedPassword = hashPassword(password);

    // Doctor specific fields if provided during sign-up
    const specialty = getOptionalString(formData, "specialty");
    const experienceStr = getOptionalString(formData, "experience");
    const credentialUrl = getOptionalString(formData, "credentialUrl");
    const description = getOptionalString(formData, "description");
    const consultationFeeStr = getOptionalString(formData, "consultationFee");

    const experience = experienceStr ? Number.parseInt(experienceStr, 10) : null;
    const consultationFee = consultationFeeStr ? Number.parseFloat(consultationFeeStr) : 15000;

    if (role === "DOCTOR" && (!Number.isFinite(consultationFee) || consultationFee < 1000)) {
      return { success: false, message: "Consultation fee must be at least ₦1,000." };
    }

    const newUser = await db.user.create({
      data: {
        name,
        email,
        phone,
        imageUrl: role === "DOCTOR" ? imageUrl : null,
        password: hashedPassword,
        role,
        failedLoginAttempts: 0,
        verificationStatus: role === "DOCTOR" ? "PENDING" : "VERIFIED",
        consultationFee: role === "DOCTOR" ? consultationFee : 0,
        specialty: role === "DOCTOR" ? specialty : null,
        experience: role === "DOCTOR" && experience !== null && Number.isFinite(experience) ? experience : null,
        credentialUrl: role === "DOCTOR" ? credentialUrl : null,
        description: role === "DOCTOR" ? description : null,
        totalEarnings: 0,
        availableBalance: 0,
      },
    });

    const token = signSessionToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    await setAuthCookie(token);

    revalidatePath("/");

    const doctorComplete = role === "DOCTOR" && specialty && credentialUrl;
    return {
      success: true,
      redirect: role === "DOCTOR" ? (doctorComplete ? "/doctor/verification" : "/onboarding") : "/patient",
      message: "Account created successfully!",
    };
  } catch (error: unknown) {
    console.error("Register Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to create account.",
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
