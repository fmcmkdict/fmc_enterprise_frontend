import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Upload } from "lucide-react";
import { Field } from "@/components/shared/Field";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/errors";
import { uploadLocations } from "@/modules/administration/api";

function UploadError({ error }: { error: unknown }) {
  const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
  if (Array.isArray(detail) && detail[0]?.row) {
    return (
      <div role="alert" className="text-destructive text-sm">
        <p>Nothing was imported. Correct these rows and try again.</p>
        <ul className="mt-2 max-h-40 list-disc overflow-y-auto pl-5">
          {detail.map(({ row, field, error }) => (
            <li key={row}>Row {row} ({field}) — {error}</li>
          ))}
        </ul>
      </div>
    );
  }
  return <p role="alert" className="text-destructive text-sm">{errorMessage(error)}</p>;
}

export function UploadLocationsDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const upload = useMutation({ mutationFn: uploadLocations, gcTime: 0 });
  const result = upload.data;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (upload.isPending) return;
        if (next) {
          setFile(null);
          upload.reset();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm"><Upload aria-hidden="true" /> Upload locations</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!upload.isPending}>
        <DialogHeader>
          <DialogTitle>{result ? "Location import complete" : "Upload locations"}</DialogTitle>
          <DialogDescription>
            {result ? file?.name : (
              <>Import states and local government areas (LGAs). The first worksheet must have
                columns named <code>state_name</code> and <code>lga_name</code>.</>
            )}
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <>
            <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm tabular-nums">
              <dt>States created</dt><dd>{result.states_created}</dd>
              <dt>Existing states</dt><dd>{result.states_existing}</dd>
              <dt>LGAs created</dt><dd>{result.local_govts_created}</dd>
              <dt>Existing LGAs</dt><dd>{result.local_govts_existing}</dd>
              <dt>Duplicate rows skipped</dt><dd>{result.duplicate_rows}</dd>
            </dl>
            <DialogFooter>
              <DialogClose asChild><Button>Done</Button></DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form className="grid gap-4" onSubmit={(event) => {
            event.preventDefault();
            if (file && !upload.isPending) upload.mutate(file);
          }}>
            <Field label="Excel file" hint=".xlsx or .xls, up to 2 MB">
              {(id) => (
                <Input
                  id={id}
                  name="file"
                  type="file"
                  accept=".xlsx,.xls"
                  disabled={upload.isPending}
                  required
                  onChange={(event) => {
                    upload.reset();
                    setFile(event.target.files?.[0] ?? null);
                  }}
                />
              )}
            </Field>
            {upload.error && <UploadError error={upload.error} />}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={upload.isPending}>Cancel</Button>
              </DialogClose>
              <Button type="submit" disabled={!file || upload.isPending}>
                {upload.isPending ? "Uploading…" : "Upload"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
