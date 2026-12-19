import { Wrench } from "lucide-react";

import { setMaintenanceWorkerActiveAction } from "@/app/actions/auth";
import { MaintenanceWorkerForm } from "@/components/admin/maintenance-worker-form";
import { PageHeading } from "@/components/dashboard/page-heading";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function MaintenanceWorkersPage() {
  await requireRole("ADMIN");

  const workers = await prisma.user.findMany({
    where: { role: "MAINTENANCE" },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      username: true,
      isActive: true,
      createdAt: true,
    },
  });
  const activeCount = workers.filter((worker) => worker.isActive).length;

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Campus operations"
        title="Maintenance workers"
        description="Create the accounts your maintenance staff use to sign in. Only administrators can add or deactivate a worker."
        aside={<Badge tone="info">{workers.length} accounts</Badge>}
      />

      <div className="grid items-start gap-8 xl:grid-cols-[380px_minmax(0,1fr)]">
        <section aria-labelledby="new-worker">
          <SectionHeading
            id="new-worker"
            eyebrow="Provision access"
            title="New maintenance worker"
            description="Set a username and password, then hand them to the worker."
          />
          <div className="mt-4 border border-line bg-paper p-5">
            <MaintenanceWorkerForm />
          </div>
        </section>

        <section aria-labelledby="workers">
          <SectionHeading
            id="workers"
            eyebrow="Directory"
            title="Maintenance staff"
            description="Deactivated workers keep their history but cannot sign in."
            aside={<Badge tone="neutral">{activeCount} active</Badge>}
          />
          <div className="mt-4 border border-line bg-paper">
            {workers.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No maintenance workers yet"
                description="Create the first account with the form on the left."
              />
            ) : (
              <ul className="divide-y divide-line">
                {workers.map((worker) => (
                  <li key={worker.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-forest">{worker.name}</p>
                        <Badge tone={worker.isActive ? "success" : "neutral"}>
                          {worker.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-ink-soft">{worker.username}</p>
                      <p className="text-[11px] text-ink-soft">Added {formatDate(worker.createdAt)}</p>
                    </div>
                    <form action={setMaintenanceWorkerActiveAction}>
                      <input type="hidden" name="id" value={worker.id} />
                      <input type="hidden" name="isActive" value={worker.isActive ? "false" : "true"} />
                      <Button type="submit" size="sm" variant={worker.isActive ? "danger" : "secondary"}>
                        {worker.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
