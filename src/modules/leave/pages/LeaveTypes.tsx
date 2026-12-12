import { useState } from "react";
import { Plus, MoreHorizontal, Pencil, Trash } from "lucide-react";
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
  useLeaveTypes,
  useCreateLeaveType,
  useUpdateLeaveType,
  useDeleteLeaveType,
} from "@/modules/leave/useLeaveType";
import { LeaveType } from "@/modules/leave/leaveType";

const LeaveTypes = () => {
  const { data: leaveTypes, isLoading } = useLeaveTypes();
  const createMutation = useCreateLeaveType();
  const updateMutation = useUpdateLeaveType();
  const deleteMutation = useDeleteLeaveType();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [numberOfDays, setNumberOfDays] = useState<number | "">("");
  const [multipleTimes, setMultipleTimes] = useState(false);
  const [description, setDescription] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<LeaveType | null>(null);
  const [editName, setEditName] = useState("");
  const [editNumberOfDays, setEditNumberOfDays] = useState<number | "">("");
  const [editMultipleTimes, setEditMultipleTimes] = useState(false);
  const [editDescription, setEditDescription] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toDelete, setToDelete] = useState<LeaveType | null>(null);

  const resetCreateForm = () => {
    setName("");
    setNumberOfDays("");
    setMultipleTimes(false);
    setDescription("");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      {
        name: name.trim(),
        number_of_days: Number(numberOfDays),
        multiple_times: multipleTimes,
        description: description.trim(),
      },
      {
        onSuccess: (data) => {
          toast.success(`Leave type '${data.name}' created`);
          resetCreateForm();
          setCreateOpen(false);
        },
        onError: (error) => {
          const msg = (error as { response?: { data?: { message?: string } } })
            ?.response?.data?.message;
          toast.error(msg || "Failed to create leave type");
        },
      }
    );
  };

  const openEdit = (lt: LeaveType) => {
    setEditing(lt);
    setEditName(lt.name);
    setEditNumberOfDays(lt.number_of_days);
    setEditMultipleTimes(lt.multiple_times);
    setEditDescription(lt.description || "");
    setEditOpen(true);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateMutation.mutate(
      {
        id: editing.id,
        data: {
          name: editName.trim(),
          number_of_days: Number(editNumberOfDays),
          multiple_times: editMultipleTimes,
          description: editDescription.trim(),
        },
      },
      {
        onSuccess: (data) => {
          toast.success(`Leave type '${data.name}' updated`);
          setEditOpen(false);
          setEditing(null);
        },
        onError: (error) => {
          const msg = (error as { response?: { data?: { message?: string } } })
            ?.response?.data?.message;
          toast.error(msg || "Failed to update leave type");
        },
      }
    );
  };

  const openDelete = (lt: LeaveType) => {
    setToDelete(lt);
    setDeleteOpen(true);
  };

  const handleDelete = () => {
    if (!toDelete) return;
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(`Leave type '${toDelete.name}' deleted`);
        setDeleteOpen(false);
        setToDelete(null);
      },
      onError: (error) => {
        const msg = (error as { response?: { data?: { message?: string } } })
          ?.response?.data?.message;
        toast.error(msg || "Failed to delete leave type");
      },
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Leave Types</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Leave Type
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle>Add Leave Type</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4 mt-2">
              <div className="grid gap-2">
                <Label htmlFor="ltName">Name</Label>
                <Input
                  id="ltName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ltDays">Number of Days</Label>
                <Input
                  id="ltDays"
                  type="number"
                  value={numberOfDays}
                  onChange={(e) =>
                    setNumberOfDays(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ltMultiple">Multiple Times</Label>
                <select
                  id="ltMultiple"
                  value={String(multipleTimes)}
                  onChange={(e) => setMultipleTimes(e.target.value === "true")}
                  className="rounded-md border px-2 py-1"
                >
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ltDesc">Description</Label>
                <Input
                  id="ltDesc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setCreateOpen(false)}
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
              <TableHead>Days</TableHead>
              <TableHead>Multiple</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center text-muted-foreground"
                >
                  Loading...
                </TableCell>
              </TableRow>
            ) : leaveTypes && leaveTypes.length > 0 ? (
              leaveTypes.map((lt) => (
                <TableRow key={lt.id}>
                  <TableCell className="font-medium">{lt.name}</TableCell>
                  <TableCell>{lt.number_of_days}</TableCell>
                  <TableCell>{lt.multiple_times ? "Yes" : "No"}</TableCell>
                  <TableCell>{lt.description}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(lt)}>
                          <Pencil className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => openDelete(lt)}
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
                  colSpan={5}
                  className="text-center text-muted-foreground"
                >
                  No leave types found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              Edit Leave Type{editing ? `: ${editing.name}` : ""}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="flex flex-col gap-4 mt-2">
            <div className="grid gap-2">
              <Label htmlFor="editName">Name</Label>
              <Input
                id="editName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="editDays">Number of Days</Label>
              <Input
                id="editDays"
                type="number"
                value={editNumberOfDays}
                onChange={(e) =>
                  setEditNumberOfDays(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="editMultiple">Multiple Times</Label>
              <select
                id="editMultiple"
                value={String(editMultipleTimes)}
                onChange={(e) =>
                  setEditMultipleTimes(e.target.value === "true")
                }
                className="rounded-md border px-2 py-1"
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="editDesc">Description</Label>
              <Input
                id="editDesc"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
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
            <DialogTitle>Delete Leave Type</DialogTitle>
          </DialogHeader>
          <div className="mt-2 mb-4">
            Are you sure you want to delete{" "}
            {toDelete ? `"${toDelete.name}"` : "this leave type"}? This action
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

export default LeaveTypes;
