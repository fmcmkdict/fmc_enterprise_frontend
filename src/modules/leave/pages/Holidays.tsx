import { useState } from "react";
import { MoreHorizontal, Pencil, Trash, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useHolidays,
  useCreateHoliday,
  useUpdateHoliday,
  useDeleteHoliday,
} from "@/modules/leave/useHoliday";
import { HolidayType } from "@/modules/leave/holidayType";

const Holidays = () => {
  const { data: holidays, isLoading } = useHolidays();
  const updateMutation = useUpdateHoliday();
  const deleteMutation = useDeleteHoliday();
  const createMutation = useCreateHoliday();

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<HolidayType | null>(null);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [holidayType, setHolidayType] = useState("");
  const [description, setDescription] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toDelete, setToDelete] = useState<HolidayType | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [cName, setCName] = useState("");
  const [cStartDate, setCStartDate] = useState("");
  const [cEndDate, setCEndDate] = useState("");
  const [cIsRecurring, setCIsRecurring] = useState(false);
  const [cHolidayType, setCHolidayType] = useState("");
  const [cDescription, setCDescription] = useState("");

  const resetCreateForm = () => {
    setCName("");
    setCStartDate("");
    setCEndDate("");
    setCIsRecurring(false);
    setCHolidayType("");
    setCDescription("");
  };

  const openEdit = (h: HolidayType) => {
    setEditing(h);
    setName(h.name);
    // expect ISO date strings; convert to YYYY-MM-DD for input[type=date]
    setStartDate(h.start_date ? h.start_date.split("T")[0] : "");
    setEndDate(h.end_date ? h.end_date.split("T")[0] : "");
    setIsRecurring(Boolean(h.is_recurring));
    setHolidayType(h.holiday_type);
    setDescription(h.description || "");
    setEditOpen(true);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateMutation.mutate(
      {
        id: editing.id,
        data: {
          name: name.trim(),
          start_date: startDate,
          end_date: endDate,
          is_recurring: isRecurring,
          holiday_type: holidayType.trim(),
          description: description.trim(),
        },
      },
      {
        onSuccess: (data) => {
          toast.success(`Holiday '${data.name}' updated`);
          setEditOpen(false);
          setEditing(null);
        },
        onError: (error) => {
          const msg = (error as { response?: { data?: { message?: string } } })
            ?.response?.data?.message;
          toast.error(msg || "Failed to update holiday");
        },
      }
    );
  };

  const openDelete = (h: HolidayType) => {
    setToDelete(h);
    setDeleteOpen(true);
  };

  const handleDelete = () => {
    if (!toDelete) return;
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(`Holiday '${toDelete.name}' deleted`);
        setDeleteOpen(false);
        setToDelete(null);
      },
      onError: (error) => {
        const msg = (error as { response?: { data?: { message?: string } } })
          ?.response?.data?.message;
        toast.error(msg || "Failed to delete holiday");
      },
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Holidays</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Holiday
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[560px]">
            <DialogHeader>
              <DialogTitle>Add Holiday</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate(
                  {
                    name: cName.trim(),
                    start_date: cStartDate,
                    end_date: cEndDate,
                    is_recurring: cIsRecurring,
                    holiday_type: cHolidayType.trim(),
                    description: cDescription.trim(),
                  },
                  {
                    onSuccess: (data) => {
                      toast.success(`Holiday '${data.name}' created`);
                      resetCreateForm();
                      setCreateOpen(false);
                    },
                    onError: (error) => {
                      const msg = (
                        error as { response?: { data?: { message?: string } } }
                      )?.response?.data?.message;
                      toast.error(msg || "Failed to create holiday");
                    },
                  }
                );
              }}
              className="flex flex-col gap-4 mt-2"
            >
              <div className="grid gap-2">
                <Label htmlFor="cName">Name</Label>
                <Input
                  id="cName"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="cStart">Start Date</Label>
                  <Input
                    id="cStart"
                    type="date"
                    value={cStartDate}
                    onChange={(e) => setCStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="cEnd">End Date</Label>
                  <Input
                    id="cEnd"
                    type="date"
                    value={cEndDate}
                    onChange={(e) => setCEndDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cRecurring">Recurring</Label>
                <select
                  id="cRecurring"
                  value={String(cIsRecurring)}
                  onChange={(e) => setCIsRecurring(e.target.value === "true")}
                  className="rounded-md border px-2 py-1"
                >
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cType">Holiday Type</Label>
                <select
                  id="cType"
                  value={cHolidayType}
                  onChange={(e) => setCHolidayType(e.target.value)}
                  className="rounded-md border px-2 py-1"
                >
                  <option value="">Select type</option>
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="RELIGIOUS">RELIGIOUS</option>
                  <option value="CULTURAL">CULTURAL</option>
                  <option value="ORGANIZATIONAL">ORGANIZATIONAL</option>
                  <option value="WEEKEND_ADJUSTED">WEEKEND_ADJUSTED</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cDesc">Description</Label>
                <Input
                  id="cDesc"
                  value={cDescription}
                  onChange={(e) => setCDescription(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    resetCreateForm();
                  }}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Adding..." : "Add"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>End</TableHead>
              <TableHead>Recurring</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  Loading...
                </TableCell>
              </TableRow>
            ) : holidays && holidays.length > 0 ? (
              holidays.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-medium">{h.name}</TableCell>
                  <TableCell>
                    {h.start_date ? h.start_date.split("T")[0] : ""}
                  </TableCell>
                  <TableCell>
                    {h.end_date ? h.end_date.split("T")[0] : ""}
                  </TableCell>
                  <TableCell>{h.is_recurring ? "Yes" : "No"}</TableCell>
                  <TableCell>{h.holiday_type}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(h)}>
                          <Pencil className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => openDelete(h)}
                        >
                          <Trash className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  No holidays found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>
              Edit Holiday{editing ? `: ${editing.name}` : ""}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="flex flex-col gap-4 mt-2">
            <div className="grid gap-2">
              <Label htmlFor="hName">Name</Label>
              <Input
                id="hName"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <div>
                <Label htmlFor="hStart">Start Date</Label>
                <Input
                  id="hStart"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="hEnd">End Date</Label>
                <Input
                  id="hEnd"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hRecurring">Recurring</Label>
              <select
                id="hRecurring"
                value={String(isRecurring)}
                onChange={(e) => setIsRecurring(e.target.value === "true")}
                className="rounded-md border px-2 py-1"
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hType">Holiday Type</Label>
              <select
                id="hType"
                value={holidayType}
                onChange={(e) => setHolidayType(e.target.value)}
                className="rounded-md border px-2 py-1"
              >
                <option value="">Select type</option>
                <option value="PUBIC">PUBIC</option>
                <option value="RELIGIOUS">RELIGIOUS</option>
                <option value="CULTURAL">CULTURAL</option>
                <option value="ORGANIZATIONAL">ORGANIZATIONAL</option>
                <option value="WEEKEND_ADJUSTED">WEEKEND_ADJUSTED</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hDesc">Description</Label>
              <Input
                id="hDesc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setEditOpen(false);
                  setEditing(null);
                }}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Delete Holiday</DialogTitle>
          </DialogHeader>
          <div className="mt-2 mb-4">
            Are you sure you want to delete{" "}
            {toDelete ? `"${toDelete.name}"` : "this holiday"}? This action
            cannot be undone.
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteOpen(false);
                setToDelete(null);
              }}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Holidays;
