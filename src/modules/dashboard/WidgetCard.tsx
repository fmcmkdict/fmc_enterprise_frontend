import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function WidgetCard({ title, to, children }: { title: string; to?: string; children: ReactNode }) {
  return (
    <Card className="h-full gap-3 py-4">
      <CardHeader className="flex flex-row items-center justify-between px-4">
        <CardTitle className="text-sm">{title}</CardTitle>
        {to && <Link to={to} className="text-muted-foreground text-xs hover:underline">View all</Link>}
      </CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  );
}

export const Figure = ({ value, label }: { value: number; label: string }) => (
  <p className="text-3xl font-semibold">
    {value} <span className="text-muted-foreground text-sm font-normal">{label}</span>
  </p>
);

export function List({ items }: { items: { key: string | number; left: ReactNode; right: ReactNode }[] }) {
  return (
    <ul className="divide-y text-sm">
      {items.map((i) => (
        <li key={i.key} className="flex items-center justify-between gap-3 py-2">
          <span className="min-w-0 truncate">{i.left}</span>
          <span className="shrink-0">{i.right}</span>
        </li>
      ))}
    </ul>
  );
}
