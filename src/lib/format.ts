const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export const monthName = (month: number) => MONTHS[month - 1] ?? String(month);

export const periodLabel = (year?: number | null, month?: number | null) =>
  year && month ? `${monthName(month)} ${year}` : "Unknown period";

export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-NG", { dateStyle: "medium" }) : "—";

export const formatSize = (bytes?: number | null) =>
  bytes == null ? "—" : bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const fullName = (u: { sur_name: string; first_name: string; other_name?: string | null }) =>
  [u.sur_name, u.first_name, u.other_name].filter(Boolean).join(" ");

export const titleCase = (value: string) =>
  value.toLowerCase().replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());

