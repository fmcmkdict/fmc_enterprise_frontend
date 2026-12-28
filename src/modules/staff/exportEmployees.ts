import { saveBlob } from "@/lib/download";
import { formatDate, fullName } from "@/lib/format";
import { listStaff } from "./api";

function csvCell(value: string) {
  // Spreadsheet apps may interpret names and other user input as formulas.
  const text = /^\s*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function exportEmployees(search: string, signal: AbortSignal) {
  const rows = ["Name,Username,Email,Status,Roles,Superuser,Created"];
  let skip = 0;
  while (true) {
    const { items, total } = await listStaff({ search, skip, limit: 100 }, signal);
    if (!items.length) throw new Error("The employee list changed. Please try exporting again.");
    for (const person of items) {
      rows.push([
        fullName(person),
        person.username,
        person.email ?? "",
        person.is_active ? "Active" : "Inactive",
        person.roles.map((role) => role.name).join(", "),
        person.is_superuser ? "Yes" : "No",
        formatDate(person.created_at),
      ].map(csvCell).join(","));
    }
    skip += items.length;
    if (skip >= total) break;
  }

  const csv = new Blob(["\uFEFF", rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
  saveBlob(csv, "employees.csv");
}
