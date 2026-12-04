import { createHash, randomBytes, scrypt as callbackScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import nodemailer from "nodemailer";
import Student from "../models/student.js";

const scrypt = promisify(callbackScrypt);
export const STUDENT_SESSION_COOKIE = "student_session";

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("base64url");
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(hash).toString("base64url")}`;
}

export async function verifyPassword(password, passwordHash) {
  const [algorithm, salt, encodedHash] = passwordHash?.split("$") ?? [];
  if (algorithm !== "scrypt" || !salt || !encodedHash) return false;

  const expectedHash = Buffer.from(encodedHash, "base64url");
  const actualHash = Buffer.from(await scrypt(password, salt, expectedHash.length));
  return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash);
}

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function setStudentSession(response, token) {
  response.cookie(STUDENT_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearStudentSession(response) {
  response.clearCookie(STUDENT_SESSION_COOKIE, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function requireStudent(request, response, next) {
  const cookie = request.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${STUDENT_SESSION_COOKIE}=`));
  const token = cookie?.slice(STUDENT_SESSION_COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
    return response.status(401).json({ message: "Please sign in to continue." });
  }

  const student = await Student.findOne({ sessionTokenHash: hashSessionToken(token) })
    .select("+passwordHash +sessionTokenHash");
  if (!student) {
    clearStudentSession(response);
    return response.status(401).json({ message: "Your session has expired. Please sign in again." });
  }

  request.student = student;
  return next();
}

export function getMailTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535 || Boolean(user) !== Boolean(pass)) {
    const error = new Error("Student password recovery email is not configured. Set SMTP_HOST, SMTP_PORT, and SMTP_FROM; set SMTP_USER and SMTP_PASS together if authentication is required.");
    error.status = 503;
    throw error;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    ...(user ? { auth: { user, pass } } : {}),
  });
}

export async function sendPasswordResetEmail(transport, recipient, code) {
  const from = process.env.SMTP_FROM.trim();
  await transport.sendMail({
    from,
    to: recipient,
    subject: "Your student portal password reset code",
    text: `Your student portal password reset code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
  });
}
