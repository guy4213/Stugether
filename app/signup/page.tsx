import { SignupClosed } from "@/components/auth/signup-closed";
import { SignupForm } from "@/components/auth/signup-form";
import { isSignupOpen } from "@/lib/auth/signup-gate";

// /signup — the signup form, or while signups are closed (lib/auth/signup-gate.ts)
// a notice that they open soon.
export default function SignUpPage() {
  return isSignupOpen() ? <SignupForm /> : <SignupClosed />;
}
