import api from "@/api/api";
import { HolidayType } from "@/modules/leave/holidayType";

export type CreateHolidayPayload = {
  name: string;
  start_date: string; // ISO date string
  end_date: string; // ISO date string
  is_recurring: boolean;
  holiday_type: string;
  description?: string;
};

/**
 * List all holidays
 */
export const listHolidays = async (): Promise<HolidayType[]> => {
  const res = await api.get("/api/v1/leave/holidays");
  return res.data;
};

/**
 * Create a new holiday
 */
export const createHoliday = async (
  payload: CreateHolidayPayload,
): Promise<HolidayType> => {
  const res = await api.post("/api/v1/leave/holidays", payload);
  return res.data;
};

/**
 * Retrieve a single holiday by id
 */
export const getHoliday = async (id: number): Promise<HolidayType> => {
  const res = await api.get(`/api/v1/leave/holidays/${id}`);
  return res.data;
};

export type UpdateHolidayPayload = {
  id: number;
  data: Partial<CreateHolidayPayload>;
};

/**
 * Update a holiday
 */
export const updateHoliday = async ({
  id,
  data,
}: UpdateHolidayPayload): Promise<HolidayType> => {
  const res = await api.patch(`/api/v1/leave/holidays/${id}`, data);
  return res.data;
};

/**
 * Delete a holiday
 */
export const deleteHoliday = async (id: number): Promise<void> => {
  await api.delete(`/api/v1/leave/holidays/${id}`);
};
