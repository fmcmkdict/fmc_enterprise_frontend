import { type FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Field";
import { errorMessage } from "@/lib/errors";
import { activateAccount, changePassword } from "../api";
import { HOME_PATH } from "../returnPath";
import { useLogout } from "../useAuth";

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
    setError(null);
    setPending(true);
    try {
      await onSubmit(password, String(form.get("current") ?? ""));
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {askCurrent && (
        <Field label="Current password">
          {(id) => <Input id={id} name="current" type="password" autoComplete="current-password" required minLength={8} />}
        </Field>
      )}
      <Field label="New password" hint="At least 8 characters.">
        {(id) => <Input id={id} name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />}
      </Field>
      <Field label="Confirm new password">
        {(id) => <Input id={id} name="confirm" type="password" autoComplete="new-password" required />}
      </Field>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving..." : submitLabel}</Button>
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
    <div className="grid gap-6">
      <h2 className="text-2xl font-bold">Set your password</h2>
      <PasswordForm
        submitLabel="Activate account"
        onSubmit={async (password) => {
          await activateAccount(token, password);
          queryClient.clear();
          navigate(HOME_PATH, { replace: true });
        }}
      />
    </div>
  );
}

export function ChangePassword() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = useLogout();
  return (
    <main className="mx-auto grid min-h-screen w-full max-w-sm content-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Change your password</h1>
        <p className="text-muted-foreground text-sm">Choose a new password for your account.</p>
      </div>
      <PasswordForm
        askCurrent
        submitLabel="Update password"
        onSubmit={async (password, current) => {
          await changePassword(current, password);
          await queryClient.resetQueries({ queryKey: ["auth"] });
          navigate(HOME_PATH, { replace: true });
        }}
      />
      <Button variant="ghost" onClick={logout}>Sign out</Button>
    </main>
  );
}
