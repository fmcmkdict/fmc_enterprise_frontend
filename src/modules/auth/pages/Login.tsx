import { type FormEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Field";
import { errorMessage } from "@/lib/errors";
import { login } from "../api";
import { safeReturnPath } from "../returnPath";

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const signIn = async (username: string, password: string) => {
    setError(null);
    setPending(true);
    try {
      await login(username, password);
      queryClient.clear();
      navigate(safeReturnPath(location.state?.from), { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Sign in failed."));
      setPending(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    signIn(String(form.get("username")).trim(), String(form.get("password")));
  };

  return (
    <div className="grid gap-7">
      <div className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-200/70">
          Staff Portal
        </span>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Sign in to your account
        </h2>
        <p className="text-sm text-slate-500">
          Enter your credentials to continue to your workspace.
        </p>
      </div>

      <form onSubmit={submit} className="grid gap-4">
        <Field label="Username">
          {(id) => (
            <div className="relative">
              <UserRound
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                id={id}
                name="username"
                autoComplete="username"
                placeholder="Enter your username"
                required
                minLength={2}
                disabled={pending}
                className="h-11 rounded-lg border-slate-200 bg-slate-50/50 pl-9.5 text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-700 focus-visible:bg-white focus-visible:ring-teal-700/15"
              />
            </div>
          )}
        </Field>

        <Field label="Password">
          {(id) => (
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                id={id}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                minLength={8}
                disabled={pending}
                className="h-11 rounded-lg border-slate-200 bg-slate-50/50 pr-10 pl-9.5 text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-700 focus-visible:bg-white focus-visible:ring-teal-700/15"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={pending}
                className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-teal-700/30 focus-visible:outline-none disabled:opacity-50"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200/80 bg-red-50/90 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={pending}
          className="group mt-1 h-11 w-full rounded-lg bg-[#0f2438] text-sm font-medium text-white shadow-sm transition-all hover:bg-[#173652] focus-visible:ring-[#0f2438]/25 active:scale-[0.99]"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>

        <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-500 ring-1 ring-slate-200/60">
          <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          <p className="leading-relaxed">
            Forgot your password? Contact the ICT or HR office for assistance.
          </p>
        </div>
      </form>
    </div>
  );
}
