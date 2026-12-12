import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listHolidays,
  getHoliday,
  createHoliday,
  updateHoliday,
  deleteHoliday,
  CreateHolidayPayload,
  UpdateHolidayPayload,
} from "@/modules/leave/holidayService";
import { HolidayType } from "@/modules/leave/holidayType";

export const useHolidays = () => {
  return useQuery<HolidayType[], unknown>({
    queryKey: ["holidays"],
    queryFn: () => listHolidays(),
  });
};

export const useHoliday = (id?: number) => {
  return useQuery<HolidayType, unknown>({
    queryKey: ["holidays", id],
    queryFn: () => getHoliday(id!),
    enabled: typeof id === "number",
  });
};

export const useCreateHoliday = () => {
  const qc = useQueryClient();
  return useMutation<HolidayType, unknown, CreateHolidayPayload>({
    mutationFn: (payload: CreateHolidayPayload) => createHoliday(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
};

export const useUpdateHoliday = () => {
  const qc = useQueryClient();
  return useMutation<HolidayType, unknown, UpdateHolidayPayload>({
    mutationFn: (payload: UpdateHolidayPayload) => updateHoliday(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
};

export const useDeleteHoliday = () => {
  const qc = useQueryClient();
  return useMutation<void, unknown, number>({
    mutationFn: (id: number) => deleteHoliday(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
};

export default {
  useHolidays,
  useHoliday,
  useCreateHoliday,
  useUpdateHoliday,
  useDeleteHoliday,
};
