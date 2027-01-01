import type { Principal } from "@/access/types";

export interface Permission {
  id: number;
  name: string;
  description: string | null;
}

export interface Role {
  id: number;
  name: string;
  description: string | null;
  permissions: Permission[];
}

/** `UserRead` in the API. */
export interface StaffUser {
  id: number;
  sur_name: string;
  first_name: string;
  other_name: string | null;
  email: string | null;
  username: string;
  is_active: boolean;
  is_superuser: boolean;
  must_change_password: boolean;
  created_at: string;
  created_by_id: number | null;
  roles: Role[];
}

/** `UserAccessRead` in the API: `GET /api/v1/users/search`. */
export interface UserAccess extends StaffUser {
  ippis_number: string | null;
  role_names: string[];
  permission_names: string[];
}

/** `GET /api/v1/users/me` (`UserMeRead` in the API). */
export interface AuthUser extends StaffUser, Principal {
  ippis_number?: string | null;
  sex?: string | null;
  file_number?: string | null;
  designation?: string | null;
  educational_qualification?: string | null;
  date_of_birth?: string | null;
  date_of_first_appointment?: string | null;
  date_of_confirmation?: string | null;
  department_id?: number | null;
  department_name?: string | null;
  unit_id?: number | null;
  unit_name?: string | null;
}
