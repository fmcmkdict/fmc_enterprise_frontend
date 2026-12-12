import { type FormEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Field";
import { demoAccounts } from "@/demo/accounts";
import { errorMessage } from "@/lib/errors";
import { login } from "../api";
import { safeReturnPath } from "../returnPath";

const DEMO = import.meta.env.DEV && import.meta.env.VITE_DEMO === "true";

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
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
    <div className="grid gap-6">
      <h2 className="text-2xl font-bold">Sign in to your account</h2>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Username">
          {(id) => <Input id={id} name="username" autoComplete="username" required minLength={2} />}
        </Field>
        <Field label="Password">
          {(id) => <Input id={id} name="password" type="password" autoComplete="current-password" required minLength={8} />}
        </Field>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</Button>
        <p className="text-muted-foreground text-xs">Forgot your password? Contact the ICT or HR office.</p>
      </form>
      {DEMO && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="mb-2 text-sm font-medium">Demo mode: sign in as</p>
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((account) => (
              <Button key={account.username} variant="outline" size="sm" disabled={pending}
                onClick={() => signIn(account.username, "demo-password")}>
                {account.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
