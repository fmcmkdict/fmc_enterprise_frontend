import { type ComponentProps, type FormEvent, type ReactNode, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, Eye, EyeOff, Info, KeyRound, Loader2, LockKeyhole, LogOut, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Field";
import { errorMessage } from "@/lib/errors";
import { activateAccount, changePassword } from "../api";
import { HOME_PATH } from "../returnPath";
import { useLogout } from "../useAuth";

export function PasswordInput({
  icon: Icon = LockKeyhole,
  disabled,
  ...props
}: ComponentProps<typeof Input> & { icon?: LucideIcon }) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
      />
      <Input
        {...props}
        type={show ? "text" : "password"}
        disabled={disabled}
        className="h-11 rounded-lg border-slate-200 bg-slate-50/50 pr-10 pl-9.5 text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-700 focus-visible:bg-white focus-visible:ring-teal-700/15"
      />
      <button
        type="button"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow((prev) => !prev)}
        disabled={disabled}
        className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-teal-700/30 focus-visible:outline-none disabled:opacity-50"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function Heading({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-2">
      <img src="/images/backgrounds/logo.jpeg" alt="" className="mb-3 size-14 object-contain [@media(max-height:700px)]:hidden" />
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500">{description}</p>
    </div>
  );
}

function HelpNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-500 ring-1 ring-slate-200/60">
      <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}

function PasswordForm({
  askCurrent,
  submitLabel,
  onSubmit,
}: {
  askCurrent?: boolean;
  submitLabel: string;
  onSubmit: (password: string, current: string) => Promise<unknown>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) return setError("The two passwords do not match.");
    const current = String(form.get("current") ?? "");
    setError(null);
    setPending(true);
    try {
      await onSubmit(password, current);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {askCurrent && (
        <Field label="Current password">
          {(id) => (
            <PasswordInput id={id} name="current" icon={KeyRound} autoComplete="current-password" placeholder="Enter your current password" required minLength={8} readOnly={pending} />
          )}
        </Field>
      )}
      <Field label="New password" hint="At least 8 characters.">
        {(id) => (
          <PasswordInput id={id} name="password" autoComplete="new-password" placeholder="Enter a new password" required minLength={8} maxLength={128} readOnly={pending} />
        )}
      </Field>
      <Field label="Confirm new password">
        {(id) => (
          <PasswordInput id={id} name="confirm" autoComplete="new-password" placeholder="Re-enter the new password" required readOnly={pending} />
        )}
      </Field>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200/80 bg-red-50/90 px-3.5 py-2.5 text-sm text-red-700">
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
            Saving...
          </>
        ) : (
          <>
            {submitLabel}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </Button>
    </form>
  );
}

/** Landing page for the link in the onboarding email. */
export function ActivateAccount() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const token = params.get("token");

  if (!token) {
    return (
      <p className="text-sm">
        This activation link is incomplete. <Link className="underline" to="/auth/login">Go to sign in</Link>
      </p>
    );
  }
  return (
    <div className="grid gap-7">
      <Heading title="Set your password" description="Create a password to activate your staff account." />
      <PasswordForm
        submitLabel="Activate account"
        onSubmit={async (password) => {
          await activateAccount(token, password);
          queryClient.clear();
          navigate(HOME_PATH, { replace: true });
        }}
      />
      <HelpNote>Trouble activating your account? Contact the ICT or HR office for assistance.</HelpNote>
    </div>
  );
}

export function ChangePassword() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = useLogout();
  return (
    <main className="flex h-dvh overflow-auto bg-slate-50/60 p-4">
      <div className="m-auto grid w-full max-w-[420px] gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_-16px_rgba(15,36,56,0.12)] sm:px-8">
        <Heading title="Change your password" description="Choose a new password for your account." />
        <PasswordForm
          askCurrent
          submitLabel="Update password"
          onSubmit={async (password, current) => {
            await changePassword(current, password);
            await queryClient.resetQueries({ queryKey: ["auth"] });
            navigate(HOME_PATH, { replace: true });
          }}
        />
        <div className="grid gap-2">
          <HelpNote>Forgot your current password? Contact the ICT or HR office for assistance.</HelpNote>
          <Button variant="ghost" onClick={logout} className="text-slate-500 hover:text-slate-900">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </main>
  );
}
