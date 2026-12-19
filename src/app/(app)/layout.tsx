import { MotionProvider } from "@/components/motion/motion-provider";
import { AppShell } from "@/components/layout/app-shell";
import { demoLoginEnabled } from "@/lib/demo-accounts";
import { getUnreadCount } from "@/lib/notifications";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unreadCount = await getUnreadCount(user.id);
  return (
    <MotionProvider>
      <AppShell user={user} unreadCount={unreadCount} demoEnabled={demoLoginEnabled()}>
        {children}
      </AppShell>
    </MotionProvider>
  );
}
