import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fullName, titleCase } from "@/lib/format";
import { useUser } from "../useAuth";
import { ChangePasswordDialog } from "../ChangePasswordDialog";

export default function Profile() {
  const { user } = useUser();
  if (!user) return null;
  const details = [
    ["Name", fullName(user)],
    ["Username", user.username],
    ["Email", user.email ?? "—"],
    ["IPPIS number", user.ippis_number ?? "—"],
    ["Designation", user.designation ?? "—"],
    ["Department", user.department?.name ?? "—"],
    ["Unit", user.unit?.name ?? "—"],
    ["Roles", user.role_names.map(titleCase).join(", ")],
  ];
  return (
    <>
      <PageHeader title="My Profile" actions={<ChangePasswordDialog trigger={<Button variant="outline">Change password</Button>} />} />
      <Card className="max-w-2xl">
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  );
}
