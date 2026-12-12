import api from "@/api/api";
import { LeaveType } from "@/modules/leave/leaveType";

// List all leave types
export const listLeaveTypes = async (): Promise<LeaveType[]> => {
  const res = await api.get("/api/v1/leave/types");
  return res.data;
};

// Create a new leave type
export const createLeaveType = async (data: {
  name: string;
  number_of_days: number;
  multiple_times: boolean;
  description?: string;
}): Promise<LeaveType> => {
  const res = await api.post("/api/v1/leave/types", data);
  return res.data;
};

// Get details for a single leave type
export const getLeaveType = async (id: number): Promise<LeaveType> => {
  const res = await api.get(`/api/v1/leave/types/${id}`);
  return res.data;
};

// Update a leave type
export const updateLeaveType = async ({
  id,
  data,
}: {
  id: number;
  data: Partial<{
    name: string;
    number_of_days: number;
    multiple_times: boolean;
    description?: string;
  }>;
}): Promise<LeaveType> => {
  const res = await api.patch(`/api/v1/leave/types/${id}`, data);
  return res.data;
};

// Delete a leave type
export const deleteLeaveType = async (id: number): Promise<void> => {
  await api.delete(`/api/v1/leave/types/${id}`);
};
