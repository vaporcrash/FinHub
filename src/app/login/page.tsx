import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-xl font-semibold">Finance Dashboard</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
