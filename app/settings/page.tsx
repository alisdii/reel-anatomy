import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountBadge, Avatar, Card, CardBody, CardHeader, day, PageHeading, Progress } from "@/components/dashboard/ui";
import { DeleteAccountForm, EmailForm } from "@/components/settings/SettingsForms";
import { getMyProfile } from "@/lib/account";
import { getCurrentUser } from "@/lib/auth";
import { getUsage } from "@/lib/usage";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  const [profile, usage] = await Promise.all([getMyProfile(user), getUsage(user).catch(() => null)]);
  const name = profile ? `${profile.firstName} ${profile.surname}` : user.email;
  const details = [
    { label: "Email", value: user.email },
    { label: "Phone", value: profile?.phone ?? "—" },
    { label: "Age", value: profile?.age ?? "—" },
    { label: "Member since", value: profile ? day(profile.joined) : "—" },
  ];

  return (
    <>
      <PageHeading title="Profile" description="Your details, credits and account." />

      <Card>
        <div className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <Avatar name={name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-hedvig text-[28px] leading-[1.1]">{name}</h2>
              <AccountBadge role={user.role} suspended={user.suspended} used={usage?.used ?? 0} limit={usage?.limit ?? null} />
            </div>
            <p className="mt-1 break-all text-[14px] text-slate">{user.email}</p>
          </div>
        </div>
        <dl className="grid gap-x-6 gap-y-3 border-t border-deep-ink/10 p-5 text-[14px] sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
          {details.map((d) => (
            <div key={d.label} className="min-w-0">
              <dt className="text-[12px] text-slate">{d.label}</dt>
              <dd className="mt-0.5 break-words font-medium">{d.value}</dd>
            </div>
          ))}
        </dl>
        {user.suspended && (
          <p role="status" className="border-t border-deep-ink/10 bg-deep-ink px-6 py-3 text-[14px] text-white">
            Your account is restricted, so you can&apos;t run new breakdowns. Contact the admin if you think this is a mistake.
          </p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="credits-title">
          <CardHeader
            id="credits-title"
            title="Credits"
            description="Each finished breakdown uses one credit. Failed attempts are free."
          />
          <CardBody>
            {usage ? (
              <>
                <p className="text-[32px] font-semibold leading-none tabular-nums">
                  {usage.used}
                  <span className="text-[17px] font-normal text-slate">{usage.limit !== null ? ` / ${usage.limit} used` : " used · unlimited"}</span>
                </p>
                {usage.limit !== null && (
                  <>
                    <div className="mt-3">
                      <Progress value={usage.used} max={usage.limit} label={`${usage.used} of ${usage.limit} credits used`} tone={usage.used >= usage.limit ? "yellow" : "ink"} />
                    </div>
                    <p className="mt-2 text-[14px] text-slate">
                      {Math.max(0, usage.limit - usage.used)} credit{usage.limit - usage.used === 1 ? "" : "s"} left
                    </p>
                  </>
                )}
              </>
            ) : (
              <p className="text-[15px] text-slate">Your credits can&apos;t be shown right now.</p>
            )}
            <Link href="/settings/history" className="mt-4 inline-flex min-h-11 items-center text-[14px] font-medium underline underline-offset-4">
              See every reel you&apos;ve broken down
            </Link>
          </CardBody>
        </Card>

        <Card aria-labelledby="email-title">
          <CardHeader id="email-title" title="Email address" description="We'll send a confirmation link before it changes." />
          <CardBody>
            <EmailForm current={user.email} />
          </CardBody>
        </Card>
      </div>

      <Card aria-labelledby="danger-title" className="border-deep-ink/30">
        <CardHeader id="danger-title" title="Delete account" description="Remove your account and everything saved in it." />
        <CardBody>
          {user.role === "owner" ? (
            <p className="text-[15px] text-slate">You&apos;re the owner of this app, so this account can&apos;t be deleted here.</p>
          ) : (
            <DeleteAccountForm email={user.email} />
          )}
        </CardBody>
      </Card>
    </>
  );
}
