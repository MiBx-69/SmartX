import { z } from 'zod';

// Bangladesh mobile: +8801XXXXXXXXX (also accept local 01XXXXXXXXX, normalised in service)
const phone = z
  .string()
  .trim()
  .regex(/^(\+8801|01)[3-9]\d{8}$/, 'Enter a valid Bangladeshi mobile number');

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password too long') // bcrypt 72-byte limit
  .regex(/[a-zA-Z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

// A withdrawal password / PIN — kept simple (>=6 chars) and separate from login.
const withdrawalPassword = z
  .string()
  .min(6, 'Withdrawal password must be at least 6 characters')
  .max(72, 'Withdrawal password too long');

export const registerSchema = z.object({
  phone,
  password,
  // Full name is mandatory.
  displayName: z.string().trim().min(2, 'Please enter your name').max(60),
  referralCode: z.string().trim().min(4).max(20).optional(),
  // Compliance: user must accept Terms + Risk Disclosure to register.
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms and Risk Disclosure' }),
  }),
});

export const loginSchema = z.object({
  phone,
  password: z.string().min(1),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: password,
});

export const setWithdrawalPasswordSchema = z.object({
  // Required only when changing an existing withdrawal password.
  currentPassword: z.string().min(1).optional(),
  withdrawalPassword,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SetWithdrawalPasswordInput = z.infer<typeof setWithdrawalPasswordSchema>;
