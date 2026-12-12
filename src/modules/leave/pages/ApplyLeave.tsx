import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Field, NativeSelect } from "@/components/shared/Field";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/errors";
import { applyForLeave } from "../api";
import { useRefreshLeave } from "../hooks";
import { useLeaveTypes } from "../useLeaveType";

export default function ApplyLeave() {
  const types = useLeaveTypes();
  const [start, setStart] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  const refresh = useRefreshLeave();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      await applyForLeave({
        leave_type_id: Number(form.get("leave_type_id")),
        start_date: String(form.get("start_date")),
        end_date: String(form.get("end_date")),
        reason: String(form.get("reason")),
      });
      toast.success("Leave application submitted.");
      await refresh();
      navigate("/leave");
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <>
      <PageHeader title="Apply for Leave" description="The server counts working days and checks your balance." />
      <QueryState query={types} isEmpty={(d) => !d.length} empty="No leave types have been set up">
        {(leaveTypes) => (
          <Card className="max-w-xl">
            <CardContent>
              <form onSubmit={submit} className="grid gap-4">
                <Field label="Leave type">
                  {(id) => (
                    <NativeSelect id={id} name="leave_type_id" required defaultValue="">
                      <option value="" disabled>Select a leave type</option>
                      {leaveTypes.map((t) => <option key={t.id} value={t.id}>{t.name} (up to {t.number_of_days} days)</option>)}
                    </NativeSelect>
                  )}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Start date">
                    {(id) => <Input id={id} name="start_date" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />}
                  </Field>
                  <Field label="End date">{(id) => <Input id={id} name="end_date" type="date" required min={start} />}</Field>
                </div>
                <Field label="Reason">{(id) => <Textarea id={id} name="reason" required />}</Field>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <Button type="submit" disabled={pending} className="justify-self-start">
                  {pending ? "Submitting..." : "Submit application"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </QueryState>
    </>
  );
}
