import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { changePassword } from "./api";
import { PasswordInput } from "./pages/SetPassword";
import { authKeys } from "./useAuth";

/** Voluntary password change. A forced change still uses the /change-password page. */
export function ChangePasswordDialog({ trigger }: { trigger: ReactNode }) {
  const queryClient = useQueryClient();

  return (
    <FormDialog
      trigger={trigger}
      title="Change your password"
      description="Choose a new password for your account."
      submitLabel="Update password"
      successMessage="Password updated."
      onSubmit={async (form) => {
        const password = String(form.get("password"));
        if (password !== form.get("confirm")) {
          throw new Error("The two passwords do not match.");
        }
        await changePassword(String(form.get("current")), password);
        // Refetch rather than reset: a reset would blank the page behind the dialog.
        void queryClient.invalidateQueries({ queryKey: authKeys.me });
      }}
    >
      <Field label="Current password">
        {(id) => (
          <PasswordInput id={id} name="current" icon={KeyRound} autoComplete="current-password" placeholder="Enter your current password" required minLength={8} />
        )}
      </Field>
      <Field label="New password" hint="At least 8 characters.">
        {(id) => (
          <PasswordInput id={id} name="password" autoComplete="new-password" placeholder="Enter a new password" required minLength={8} maxLength={128} />
        )}
      </Field>
      <Field label="Confirm new password">
        {(id) => (
          <PasswordInput id={id} name="confirm" autoComplete="new-password" placeholder="Re-enter the new password" required />
        )}
      </Field>
    </FormDialog>
  );
}
