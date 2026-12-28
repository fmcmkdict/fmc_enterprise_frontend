import api from "@/api/api";

/** Downloads through the API so cookies and permission checks apply. */
export async function downloadFile(url: string, filename: string) {
  const response = await api.get<Blob>(url, { responseType: "blob", timeout: 120_000 });
  const header = String(response.headers["content-disposition"] ?? "");
  const name = /filename="?([^";]+)"?/.exec(header)?.[1] ?? filename;
  saveBlob(response.data, name);
}

export function saveBlob(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.click();
  URL.revokeObjectURL(href);
}
