import { z } from "zod";

export const emailSchema = z.string().trim().email().max(255);
export const passwordSchema = z
  .string()
  .min(12, "Use ao menos 12 caracteres")
  .max(72)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Senha excede o limite do algoritmo");
export const nameSchema = z.string().trim().min(2).max(100);
const loginPasswordSchema = z
  .string()
  .min(1)
  .max(72)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  full_name: nameSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const requestPasswordResetSchema = z.object({
  email: emailSchema,
});

export const confirmPasswordResetSchema = z.object({
  token: z.string().trim().min(16).max(128),
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RequestPasswordResetInput = z.infer<typeof requestPasswordResetSchema>;
export type ConfirmPasswordResetInput = z.infer<typeof confirmPasswordResetSchema>;
