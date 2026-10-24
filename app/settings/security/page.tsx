import { Card, CardBody, CardHeader, PageHeading } from "@/components/dashboard/ui";
import { PasswordForm } from "@/components/settings/SettingsForms";

export default function SecurityPage() {
  return (
    <>
      <PageHeading title="Security" description="Keep your account safe." />
      <Card aria-labelledby="password-title">
        <CardHeader id="password-title" title="Password" description="Use at least 8 characters. A short sentence is easy to remember and hard to guess." />
        <CardBody>
          <PasswordForm />
        </CardBody>
      </Card>
    </>
  );
}
