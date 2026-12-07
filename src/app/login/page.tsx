import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#f8fafc_45%,_#f1f5f9_100%)] px-4 py-12">
      <div className="mb-8 text-center">
        <p className="text-2xl font-semibold tracking-tight text-teal-800">
          Stoks
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Private admin access only
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
