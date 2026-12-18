import Link from "next/link";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  MessageSquare,
  UserRoundCheck,
} from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notifications";
import { formatDateTime } from "@/lib/format";
import { getNotifications, getUnreadCount } from "@/lib/notifications";
import { requireUser } from "@/lib/session";

const icons: Record<string, typeof Bell> = {
  ISSUE_REPORTED: ClipboardList,
  ISSUE_ASSIGNED: UserRoundCheck,
  ISSUE_STATUS: BellRing,
  ISSUE_APPROVED: CheckCircle2,
  ISSUE_REJECTED: CircleAlert,
  ISSUE_RESOLVED: CheckCircle2,
  ISSUE_COMMENT: MessageSquare,
  POTENTIAL_MATCH: Bell,
  CLAIM_SUBMITTED: ClipboardList,
  CLAIM_DECIDED: CheckCircle2,
  ITEM_RETURNED: CheckCircle2,
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const [notifications, unread] = await Promise.all([
    getNotifications(user.id),
    getUnreadCount(user.id),
  ]);

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Account"
        title="Notifications"
        description="Updates about your reports, assignments and decisions. Unread items stay at the top."
        aside={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <button
                type="submit"
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[4px] border border-line bg-paper px-3 text-[12px] font-medium text-forest transition-colors duration-150 hover:bg-sage/40"
              >
                <CheckCheck className="h-4 w-4" aria-hidden />
                Mark all read ({unread})
              </button>
            </form>
          ) : (
            <span className="inline-flex h-11 items-center rounded-[4px] border border-line bg-paper px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-moss">
              All caught up
            </span>
          )
        }
      />

      <section aria-labelledby="notification-list">
        <SectionHeading
          id="notification-list"
          eyebrow="Inbox"
          title="Recent updates"
          description="Open an item to see the report behind it."
          aside={
            <span className="rounded-[3px] border border-line bg-paper px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-soft">
              {notifications.length} total
            </span>
          }
        />

        <div className="mt-4 border border-line bg-paper">
          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="Report an issue or wait for an assignment update and it will appear here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {notifications.map((notification: typeof notifications[number]) => {
                const Icon = icons[notification.type] ?? Bell;
                const unreadItem = !notification.readAt;
                return (
                  <li
                    key={notification.id}
                    className={`flex gap-3 px-4 py-4 sm:px-5 ${
                      unreadItem ? "bg-sage/20" : ""
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                        unreadItem
                          ? "border-pulse/60 bg-pulse/15 text-[#7a4a19]"
                          : "border-line bg-ivory text-moss"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {notification.link ? (
                          <Link
                            href={notification.link}
                            className="text-[13px] font-semibold text-forest underline decoration-transparent underline-offset-4 hover:decoration-forest"
                          >
                            {notification.title}
                          </Link>
                        ) : (
                          <p className="text-[13px] font-semibold text-forest">{notification.title}</p>
                        )}
                        {unreadItem ? (
                          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-[#7a4a19]">
                            Unread
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{notification.body}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-moss">
                        {formatDateTime(notification.createdAt)}
                      </p>
                    </div>

                    {unreadItem ? (
                      <form action={markNotificationReadAction} className="shrink-0">
                        <input type="hidden" name="id" value={notification.id} />
                        <button
                          type="submit"
                          className="inline-flex h-10 cursor-pointer items-center rounded-[4px] px-2 text-[11px] font-medium text-ink-soft transition-colors duration-150 hover:bg-ivory hover:text-forest"
                        >
                          Mark read
                        </button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
