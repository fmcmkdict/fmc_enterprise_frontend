import { type FormEvent, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { errorMessage } from "@/lib/errors";

/** A dialog around a form: closes on success, shows the API's message on failure. */
export function FormDialog({
  trigger,
  onClose,
  title,
  description,
  submitLabel = "Save",
  destructive,
  successMessage,
  onSubmit,
  onOpen,
  children,
}: ({ trigger: ReactNode; onClose?: never } | { trigger?: never; onClose: () => void }) & {
  title: string;
  description?: ReactNode;
  submitLabel?: string;
  destructive?: boolean;
  successMessage?: string;
  onSubmit: (form: FormData) => Promise<unknown>;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  // Menu actions mount the dialog directly after the menu has closed.
  const [open, setOpen] = useState(!!onClose);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (next: boolean) => {
    if (pending) return;
    if (next) onOpen?.();
    setError(null);
    setOpen(next);
    if (!next) onClose?.();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onSubmit(new FormData(event.currentTarget));
      if (successMessage) toast.success(successMessage);
      setOpen(false);
      onClose?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={description ? undefined : "sr-only"}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {children}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => change(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>
              {pending ? "Working..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
