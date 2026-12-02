
import type { User } from "firebase/auth";

export type SignUpInput = {
  fullName: string;
  email: string;
  password: string;
  role?: "student" | "employer";
  termsAccepted: boolean;
};

export type CompleteProfileInput = {
  fullName: string;
  role: "student" | "employer";
  termsAccepted: boolean;
};

export function signUpUser(input: SignUpInput): Promise<User>;
export function completeProfileForCurrentUser(input: CompleteProfileInput): Promise<User>;
export function resendVerificationEmail(): Promise<void>;
export function refreshEmailVerified(): Promise<boolean>;
