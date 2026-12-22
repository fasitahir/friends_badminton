import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Admin Login",
  description: "Sign in to manage Shuttle Stats players, sessions, and matches.",
};

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <LoginForm />
    </div>
  );
}
