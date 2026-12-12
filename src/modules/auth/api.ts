import api from "@/api/api";
import type { AuthUser } from "./types";

// The JWTs are HttpOnly cookies set by the API; no token is handled here.
export const login = (username: string, password: string) =>
  api.post("/api/v1/auth/login", { username, password });

export const logout = () => api.post("/api/v1/auth/logout");

export const activateAccount = (token: string, password: string) =>
  api.post("/api/v1/auth/activate", { token, password });

export const changePassword = (current_password: string, new_password: string) =>
  api.post("/api/v1/auth/change-password", { current_password, new_password });

export const fetchMe = async () => (await api.get<AuthUser>("/api/v1/users/me")).data;
