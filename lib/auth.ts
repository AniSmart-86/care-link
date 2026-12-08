import crypto from "crypto";
import { cookies } from "next/headers";
import db from "./prisma";

const SESSION_COOKIE_NAME = "ndulinka_session";
const SESSION_SECRET = process.env.SESSION_SECRET || "ndulinka-telehealth-session-jwt-secret-2026";
const MAX_LOGIN_ATTEMPTS = 4;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes lockout

// --- 1. Password Hashing (PBKDF2 SHA512) ---
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, originalHash] = storedHash.split(":");
  const testHash = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(testHash, "hex"), Buffer.from(originalHash, "hex"));
}

// --- 2. Lightweight Cryptographic Session Token (HMAC SHA256) ---
export interface SessionPayload {
  userId: string;
  email: string;
  role: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">, expiresInHours = 72): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  const data: SessionPayload = { ...payload, exp };
  const encodedData = Buffer.from(JSON.stringify(data)).toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(encodedData).digest("base64url");
  return `${encodedData}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encodedData, signature] = token.split(".");
  const expectedSignature = crypto.createHmac("sha256", SESSION_SECRET).update(encodedData).digest("base64url");

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return null;
  }

  try {
    const data: SessionPayload = JSON.parse(Buffer.from(encodedData, "base64url").toString("utf-8"));
    if (data.exp && data.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }
    return data;
  } catch {
    return null;
  }
}

// --- 3. Cookie Management ---
export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 72 * 3600, // 3 days
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

// --- 4. Get Current Authenticated User from DB ---
export async function getCurrentUser() {
  const payload = await getSessionPayload();
  if (!payload?.userId) return null;

  try {
    const user = await db.user.findUnique({
      where: { id: payload.userId },
      include: {
        transactions: { orderBy: { createdAt: "desc" } },
        withdrawals: { orderBy: { createdAt: "desc" } },
      },
    });
    return user;
  } catch (error) {
    console.error("Failed to fetch current user:", error);
    return null;
  }
}

// --- 5. 4-Attempt Login Limit & Lockout Logic ---
export function checkAccountLockout(user: {
  lockedUntil?: Date | string | null;
}): { isLocked: boolean; minutesRemaining: number } {
  if (!user.lockedUntil) {
    return { isLocked: false, minutesRemaining: 0 };
  }

  const now = Date.now();
  const lockTime = new Date(user.lockedUntil).getTime();

  if (lockTime > now) {
    const minutesRemaining = Math.max(1, Math.ceil((lockTime - now) / 60000));
    return { isLocked: true, minutesRemaining };
  }

  return { isLocked: false, minutesRemaining: 0 };
}

export async function handleFailedLoginAttempt(user: {
  id: string;
  failedLoginAttempts?: number | null;
}): Promise<{
  isLocked: boolean;
  attemptsRemaining: number;
  minutesRemaining: number;
}> {
  const currentAttempts = (user.failedLoginAttempts || 0) + 1;

  if (currentAttempts >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    await db.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: currentAttempts,
        lockedUntil,
      },
    });
    return {
      isLocked: true,
      attemptsRemaining: 0,
      minutesRemaining: 15,
    };
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: currentAttempts,
    },
  });

  return {
    isLocked: false,
    attemptsRemaining: Math.max(0, MAX_LOGIN_ATTEMPTS - currentAttempts),
    minutesRemaining: 0,
  };
}

export async function handleSuccessfulLogin(userId: string) {
  await db.user.update({
    where: { id: userId },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });
}
