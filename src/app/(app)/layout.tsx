import { AppShell } from "@/components/layout/app-shell";
import { demoLoginsEnabled, isDemoEmail } from "@/lib/demo-mode";
import { getUnreadCount } from "@/lib/notifications";
import { getReturnAccount, requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [unreadCount, returnAccount] = await Promise.all([
    getUnreadCount(user.id),
    getReturnAccount(),
  ]);
  const demoSession = isDemoEmail(user.email);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      demoEnabled={demoLoginsEnabled()}
      demoSession={demoSession}
      canReturnToAccount={demoSession && Boolean(returnAccount && returnAccount.id !== user.id)}
    >
      {children}
    </AppShell>
  );
}
