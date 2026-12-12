import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listLeaveTypes,
  getLeaveType,
  createLeaveType,
  updateLeaveType,
  deleteLeaveType,
} from "@/modules/leave/leaveTypeService";
import { LeaveType } from "@/modules/leave/leaveType";

export function useLeaveTypes() {
  return useQuery<LeaveType[]>({
    queryKey: ["leaveTypes"],
    queryFn: listLeaveTypes,
  });
}

export function useLeaveType(id?: number) {
  return useQuery<LeaveType>({
    queryKey: ["leaveTypes", id],
    queryFn: () => getLeaveType(id as number),
    enabled: !!id,
  });
}

export function useCreateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createLeaveType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leaveTypes"] });
    },
  });
}

export function useUpdateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateLeaveType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leaveTypes"] });
    },
  });
}

export function useDeleteLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteLeaveType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leaveTypes"] });
    },
  });
}
