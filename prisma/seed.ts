import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

const PASSWORD = "Campus@2026";
const now = new Date();
const ago = (days: number, hours = 0) =>
  new Date(now.getTime() - (days * 24 + hours) * 60 * 60 * 1000);

const departments = [
  { name: "Electrical", slug: "electrical", email: "electrical@campuspulse.demo" },
  { name: "Plumbing & Water", slug: "plumbing", email: "plumbing@campuspulse.demo" },
  { name: "Housekeeping", slug: "housekeeping", email: "housekeeping@campuspulse.demo" },
  { name: "IT & Network", slug: "it-network", email: "it@campuspulse.demo" },
  { name: "Facilities & Infrastructure", slug: "facilities", email: "facilities@campuspulse.demo" },
  { name: "General Maintenance", slug: "general", email: "maintenance@campuspulse.demo" },
];

const locations = [
  { block: "North Campus", building: "Block A", name: "Main entrance", floor: "Ground" },
  { block: "North Campus", building: "Block A", name: "1st floor corridor", floor: "1st" },
  { block: "North Campus", building: "Block A", name: "2nd floor corridor", floor: "2nd" },
  { block: "North Campus", building: "Block A", name: "Lecture Hall 101", floor: "1st", room: "101" },
  { block: "Central Campus", building: "Central Library", name: "Reading room", floor: "Ground" },
  { block: "Central Campus", building: "Central Library", name: "Main stairwell", floor: "Ground" },
  { block: "Central Campus", building: "Central Library", name: "Study Room 3", floor: "1st", room: "3" },
  { block: "Central Campus", building: "Admin Block", name: "Reception", floor: "Ground" },
  { block: "Central Campus", building: "Admin Block", name: "Accessible ramp", floor: "Ground" },
  { block: "South Campus", building: "Canteen", name: "Main entrance", floor: "Ground" },
  { block: "South Campus", building: "Canteen", name: "Seating area", floor: "Ground" },
  { block: "South Campus", building: "Hostel A", name: "Washroom 2", floor: "1st" },
  { block: "South Campus", building: "Hostel A", name: "Common room", floor: "Ground" },
  { block: "South Campus", building: "Hostel B", name: "Common room", floor: "Ground" },
  { block: "South Campus", building: "Hostel B", name: "Washroom 1", floor: "1st" },
  { block: "East Campus", building: "Block C", name: "Seminar Hall 2", floor: "2nd", room: "204" },
  { block: "East Campus", building: "Block C", name: "Classroom 204", floor: "2nd", room: "204" },
  { block: "East Campus", building: "Sports Complex", name: "Outdoor ground", floor: "Ground" },
];

const users = [
  { name: "Aarav Sharma", email: "student@campuspulse.demo", role: "STUDENT" as const, department: null },
  { name: "Meera Iyer", email: "admin@campuspulse.demo", role: "ADMIN" as const, department: null },
  { name: "Ravi Kumar", email: "staff@campuspulse.demo", role: "MAINTENANCE" as const, department: "electrical" },
  { name: "Imran Sheikh", email: "plumbing@campuspulse.demo", role: "MAINTENANCE" as const, department: "plumbing" },
  { name: "Priya Nair", email: "housekeeping@campuspulse.demo", role: "MAINTENANCE" as const, department: "housekeeping" },
  { name: "Sana Qureshi", email: "sana@campuspulse.demo", role: "STUDENT" as const, department: null },
  { name: "Kabir Menon", email: "kabir@campuspulse.demo", role: "STUDENT" as const, department: null },
  { name: "Isha Rathee", email: "isha@campuspulse.demo", role: "STUDENT" as const, department: null },
];

type SeedUpdate = {
  from: "REPORTED" | "UNDER_REVIEW" | "APPROVED" | "ASSIGNED" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "REJECTED" | null;
  to: SeedUpdate["from"];
  note: string;
  actor: string;
  internal?: boolean;
  at: Date;
};

type SeedIssue = {
  complaintId: string;
  title: string;
  description: string;
  category: "ELECTRICAL" | "PLUMBING" | "CLEANLINESS" | "FURNITURE" | "INFRASTRUCTURE" | "WIFI" | "OTHER";
  status: "REPORTED" | "UNDER_REVIEW" | "APPROVED" | "ASSIGNED" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "REJECTED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  reporter: string;
  building: string;
  area: string;
  floor?: string;
  room?: string;
  landmark?: string;
  department?: string;
  assignee?: string;
  createdAt: Date;
  updates: SeedUpdate[];
  assignment?: { at: Date; dueInDays: number; status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" };
  resolutionNote?: string;
  rejectionReason?: string;
  resolvedAt?: Date;
  ai: { category: SeedIssue["category"]; priority: SeedIssue["priority"]; summary: string; reason: string; safety?: string; department: string };
};

const issueSeeds: SeedIssue[] = [
  {
    complaintId: "CP-2611-001",
    title: "Tube light flickering in Block A corridor",
    description:
      "The tube light outside Lecture Hall 101 has been flickering since yesterday evening. It buzzes loudly and sometimes goes dark for a few seconds, which is distracting during evening classes.",
    category: "ELECTRICAL",
    status: "IN_PROGRESS",
    priority: "HIGH",
    reporter: "student@campuspulse.demo",
    building: "Block A",
    area: "1st floor corridor",
    floor: "1st",
    landmark: "Outside Lecture Hall 101",
    department: "electrical",
    assignee: "staff@campuspulse.demo",
    createdAt: ago(2, 3),
    ai: {
      category: "ELECTRICAL",
      priority: "HIGH",
      summary: "Flickering corridor tube light with audible buzzing near Lecture Hall 101.",
      reason: "Electrical keywords matched: tube light, flickering, buzzing.",
      safety: "Possible loose ballast; keep the area clear until inspected.",
      department: "Electrical",
    },
    assignment: { at: ago(1, 20), dueInDays: 1, status: "IN_PROGRESS" },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported with photo evidence.", actor: "student@campuspulse.demo", at: ago(2, 3) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review by campus operations.", actor: "admin@campuspulse.demo", at: ago(1, 22) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Verified on site. Electrical team required.", actor: "admin@campuspulse.demo", at: ago(1, 21) },
      { from: "APPROVED", to: "ASSIGNED", note: "Assigned to Ravi Kumar, Electrical.", actor: "admin@campuspulse.demo", at: ago(1, 20) },
      { from: "ASSIGNED", to: "IN_PROGRESS", note: "Reached the location. Checking the ballast and wiring.", actor: "staff@campuspulse.demo", at: ago(0, 5) },
    ],
  },
  {
    complaintId: "CP-2611-002",
    title: "Water leakage near library stairwell",
    description:
      "Water is dripping from the ceiling beside the main stairwell and a small puddle is forming on the floor. It is getting wider and people are walking through it.",
    category: "PLUMBING",
    status: "ASSIGNED",
    priority: "CRITICAL",
    reporter: "sana@campuspulse.demo",
    building: "Central Library",
    area: "Main stairwell",
    floor: "Ground",
    landmark: "Beside the main staircase",
    department: "plumbing",
    assignee: "plumbing@campuspulse.demo",
    createdAt: ago(1, 6),
    ai: {
      category: "PLUMBING",
      priority: "CRITICAL",
      summary: "Active ceiling leak beside the library stairwell creating a slip hazard.",
      reason: "Water/leak keywords plus a public walkway location.",
      safety: "Wet floor on a main staircase — place a warning sign immediately.",
      department: "Plumbing & Water",
    },
    assignment: { at: ago(0, 9), dueInDays: 1, status: "ASSIGNED" },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported. Puddle visible in the photo.", actor: "sana@campuspulse.demo", at: ago(1, 6) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Priority raised after reviewing the photo.", actor: "admin@campuspulse.demo", at: ago(1, 1) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Approved as a safety-critical leak.", actor: "admin@campuspulse.demo", at: ago(0, 10) },
      { from: "APPROVED", to: "ASSIGNED", note: "Assigned to Imran Sheikh, Plumbing & Water.", actor: "admin@campuspulse.demo", at: ago(0, 9) },
    ],
  },
  {
    complaintId: "CP-2611-003",
    title: "Dustbins overflowing near canteen entrance",
    description:
      "Both dustbins at the canteen entrance are full and waste is spilling onto the pavement. It has been like this since the lunch rush.",
    category: "CLEANLINESS",
    status: "UNDER_REVIEW",
    priority: "MEDIUM",
    reporter: "kabir@campuspulse.demo",
    building: "Canteen",
    area: "Main entrance",
    floor: "Ground",
    createdAt: ago(1, 4),
    ai: {
      category: "CLEANLINESS",
      priority: "MEDIUM",
      summary: "Overflowing bins at the canteen entrance during peak hours.",
      reason: "Cleanliness keywords matched: dustbin, overflowing, waste.",
      department: "Housekeeping",
    },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "kabir@campuspulse.demo", at: ago(1, 4) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Queued for housekeeping review.", actor: "admin@campuspulse.demo", at: ago(0, 8) },
    ],
  },
  {
    complaintId: "CP-2611-004",
    title: "Broken chair in Study Room 3",
    description:
      "One of the chairs at the long table has a cracked seat and wobbles badly. It is still being used because the room is usually full.",
    category: "FURNITURE",
    status: "REPORTED",
    priority: "LOW",
    reporter: "student@campuspulse.demo",
    building: "Central Library",
    area: "Study Room 3",
    floor: "1st",
    room: "3",
    createdAt: ago(0, 7),
    ai: {
      category: "FURNITURE",
      priority: "LOW",
      summary: "Cracked and unstable chair in a shared study room.",
      reason: "Furniture keywords matched: chair, cracked, wobbles.",
      safety: "Remove the chair from service until the seat is replaced.",
      department: "General Maintenance",
    },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported with photo evidence.", actor: "student@campuspulse.demo", at: ago(0, 7) },
    ],
  },
  {
    complaintId: "CP-2611-005",
    title: "Wi-Fi dead zone in Hostel B common room",
    description:
      "The common room has almost no Wi-Fi signal in the evenings. Calls drop and students cannot submit assignments from this side of the building.",
    category: "WIFI",
    status: "APPROVED",
    priority: "MEDIUM",
    reporter: "isha@campuspulse.demo",
    building: "Hostel B",
    area: "Common room",
    floor: "Ground",
    department: "it-network",
    createdAt: ago(3, 2),
    ai: {
      category: "WIFI",
      priority: "MEDIUM",
      summary: "Recurring evening Wi-Fi drop in the Hostel B common room.",
      reason: "Network keywords matched: Wi-Fi, signal, calls drop.",
      department: "IT & Network",
    },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "isha@campuspulse.demo", at: ago(3, 2) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review.", actor: "admin@campuspulse.demo", at: ago(2, 6) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Approved for a network survey. Awaiting technician assignment.", actor: "admin@campuspulse.demo", at: ago(1, 2) },
    ],
  },
  {
    complaintId: "CP-2611-006",
    title: "Cracked tile near administrative block ramp",
    description:
      "A floor tile on the accessible ramp has cracked and lifted at one edge. It catches wheelchair wheels and is a trip hazard.",
    category: "INFRASTRUCTURE",
    status: "RESOLVED",
    priority: "HIGH",
    reporter: "sana@campuspulse.demo",
    building: "Admin Block",
    area: "Accessible ramp",
    floor: "Ground",
    department: "facilities",
    assignee: "plumbing@campuspulse.demo",
    createdAt: ago(9, 4),
    ai: {
      category: "INFRASTRUCTURE",
      priority: "HIGH",
      summary: "Lifted floor tile on the accessible ramp creating a trip hazard.",
      reason: "Infrastructure keywords plus an accessibility route.",
      safety: "Trip hazard on an accessible route.",
      department: "Facilities & Infrastructure",
    },
    assignment: { at: ago(8, 2), dueInDays: 2, status: "COMPLETED" },
    resolutionNote: "Tile replaced and the ramp surface was levelled and sealed. Area reopened.",
    resolvedAt: ago(6, 3),
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "sana@campuspulse.demo", at: ago(9, 4) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review.", actor: "admin@campuspulse.demo", at: ago(9, 1) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Approved as an accessibility hazard.", actor: "admin@campuspulse.demo", at: ago(8, 5) },
      { from: "APPROVED", to: "ASSIGNED", note: "Assigned to Imran Sheikh, Facilities.", actor: "admin@campuspulse.demo", at: ago(8, 2) },
      { from: "ASSIGNED", to: "IN_PROGRESS", note: "Tile removed, replacement ordered from stores.", actor: "plumbing@campuspulse.demo", at: ago(7, 4) },
      { from: "IN_PROGRESS", to: "RESOLVED", note: "Tile replaced, ramp levelled and sealed.", actor: "plumbing@campuspulse.demo", at: ago(6, 3) },
    ],
  },
  {
    complaintId: "CP-2611-007",
    title: "Leaking tap in boys' hostel washroom",
    description:
      "The second tap from the left keeps running after it is closed. Water is pooling around the basin and the floor stays wet all day.",
    category: "PLUMBING",
    status: "ON_HOLD",
    priority: "HIGH",
    reporter: "kabir@campuspulse.demo",
    building: "Hostel A",
    area: "Washroom 2",
    floor: "1st",
    department: "plumbing",
    assignee: "plumbing@campuspulse.demo",
    createdAt: ago(4, 5),
    ai: {
      category: "PLUMBING",
      priority: "HIGH",
      summary: "Continually running tap causing a persistently wet washroom floor.",
      reason: "Plumbing keywords matched: tap, leaking, pooling water.",
      safety: "Slippery floor; restrict access until the washer is replaced.",
      department: "Plumbing & Water",
    },
    assignment: { at: ago(3, 2), dueInDays: 1, status: "IN_PROGRESS" },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "kabir@campuspulse.demo", at: ago(4, 5) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review.", actor: "admin@campuspulse.demo", at: ago(4, 2) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Approved for plumbing repair.", actor: "admin@campuspulse.demo", at: ago(3, 6) },
      { from: "APPROVED", to: "ASSIGNED", note: "Assigned to Imran Sheikh.", actor: "admin@campuspulse.demo", at: ago(3, 2) },
      { from: "ASSIGNED", to: "IN_PROGRESS", note: "Inspected. Cartridge needs replacement.", actor: "plumbing@campuspulse.demo", at: ago(2, 4) },
      { from: "IN_PROGRESS", to: "ON_HOLD", note: "Waiting for the correct cartridge from stores. Water supply to the tap isolated.", actor: "plumbing@campuspulse.demo", at: ago(1, 3) },
    ],
  },
  {
    complaintId: "CP-2611-008",
    title: "Flickering projector in Seminar Hall 2",
    description:
      "The projector image cuts out every few minutes during presentations. HDMI cable and source were changed but the problem continues.",
    category: "ELECTRICAL",
    status: "RESOLVED",
    priority: "MEDIUM",
    reporter: "admin@campuspulse.demo",
    building: "Block C",
    area: "Seminar Hall 2",
    floor: "2nd",
    room: "204",
    department: "electrical",
    assignee: "staff@campuspulse.demo",
    createdAt: ago(12, 2),
    ai: {
      category: "ELECTRICAL",
      priority: "MEDIUM",
      summary: "Projector intermittently losing signal in Seminar Hall 2.",
      reason: "Device/power keywords matched: projector, flickering, signal.",
      department: "Electrical",
    },
    assignment: { at: ago(11, 3), dueInDays: 2, status: "COMPLETED" },
    resolutionNote: "Loose power connector reseated and the projector lamp hours were reset. Tested for 20 minutes.",
    resolvedAt: ago(9, 5),
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported by campus operations.", actor: "admin@campuspulse.demo", at: ago(12, 2) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review.", actor: "admin@campuspulse.demo", at: ago(12, 1) },
      { from: "UNDER_REVIEW", to: "APPROVED", note: "Approved.", actor: "admin@campuspulse.demo", at: ago(11, 6) },
      { from: "APPROVED", to: "ASSIGNED", note: "Assigned to Ravi Kumar.", actor: "admin@campuspulse.demo", at: ago(11, 3) },
      { from: "ASSIGNED", to: "IN_PROGRESS", note: "Testing the projector with a known-good source.", actor: "staff@campuspulse.demo", at: ago(10, 4) },
      { from: "IN_PROGRESS", to: "RESOLVED", note: "Power connector reseated; 20-minute test passed.", actor: "staff@campuspulse.demo", at: ago(9, 5) },
    ],
  },
  {
    complaintId: "CP-2611-009",
    title: "Broken desk in Classroom 204",
    description: "The desk near the window has a broken leg and cannot be used safely.",
    category: "FURNITURE",
    status: "REJECTED",
    priority: "LOW",
    reporter: "kabir@campuspulse.demo",
    building: "Block C",
    area: "Classroom 204",
    floor: "2nd",
    room: "204",
    createdAt: ago(6, 3),
    rejectionReason: "Duplicate of an existing furniture report for the same classroom. Track CP-2611-004 instead.",
    ai: {
      category: "FURNITURE",
      priority: "LOW",
      summary: "Broken classroom desk reported near the window.",
      reason: "Furniture keywords matched: desk, broken leg.",
      department: "General Maintenance",
    },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "kabir@campuspulse.demo", at: ago(6, 3) },
      { from: "REPORTED", to: "UNDER_REVIEW", note: "Moved to review.", actor: "admin@campuspulse.demo", at: ago(6, 1) },
      { from: "UNDER_REVIEW", to: "REJECTED", note: "Duplicate of an existing furniture report for the same classroom.", actor: "admin@campuspulse.demo", at: ago(5, 4) },
    ],
  },
  {
    complaintId: "CP-2611-010",
    title: "Street light out near sports ground",
    description:
      "The tall light near the sports ground gate is not switching on. The path is completely dark after 6 pm and students walk back from practice through it.",
    category: "ELECTRICAL",
    status: "REPORTED",
    priority: "HIGH",
    reporter: "isha@campuspulse.demo",
    building: "Sports Complex",
    area: "Outdoor ground",
    floor: "Ground",
    landmark: "Near the gate",
    createdAt: ago(0, 2),
    ai: {
      category: "ELECTRICAL",
      priority: "HIGH",
      summary: "Unlit path at the sports ground gate after dark.",
      reason: "Electrical keywords matched: street light, not switching on.",
      safety: "Unlit walking route after evening practice.",
      department: "Electrical",
    },
    updates: [
      { from: null, to: "REPORTED", note: "Issue reported.", actor: "isha@campuspulse.demo", at: ago(0, 2) },
    ],
  },
];

async function main() {
  const departmentIds = new Map<string, string>();
  for (const department of departments) {
    const row = await prisma.department.upsert({
      where: { slug: department.slug },
      update: { name: department.name, email: department.email },
      create: department,
    });
    departmentIds.set(department.slug, row.id);
  }

  const locationIds = new Map<string, string>();
  for (const location of locations) {
    const existing = await prisma.campusLocation.findFirst({
      where: { building: location.building, name: location.name },
    });
    const row =
      existing ??
      (await prisma.campusLocation.create({
        data: { ...location, block: location.block },
      }));
    locationIds.set(`${location.building}::${location.name}`, row.id);
  }

  const userIds = new Map<string, string>();
  for (const user of users) {
    const row = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        departmentId: user.department ? departmentIds.get(user.department) : null,
        isActive: true,
      },
      create: {
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.department ? departmentIds.get(user.department) : null,
        passwordHash: hashPassword(PASSWORD),
      },
    });
    userIds.set(user.email, row.id);
  }

  const existingIssues = await prisma.issue.count();
  if (existingIssues > 0) {
    console.log(`Seed skipped: ${existingIssues} issues already exist. Use npm run db:reset to reseed.`);
    return;
  }

  for (const seed of issueSeeds) {
    const locationId = locationIds.get(`${seed.building}::${seed.area}`);
    const assigneeId = seed.assignee ? userIds.get(seed.assignee) : undefined;
    const departmentId = seed.department ? departmentIds.get(seed.department) : undefined;

    await prisma.issue.create({
      data: {
        complaintId: seed.complaintId,
        title: seed.title,
        description: seed.description,
        category: seed.category,
        status: seed.status,
        priority: seed.priority,
        aiDescription: seed.ai.summary,
        aiCategory: seed.ai.category,
        aiPriority: seed.ai.priority,
        aiReason: seed.ai.reason,
        aiMode: "rules",
        safetyNote: seed.ai.safety ?? null,
        suggestedDepartment: seed.ai.department,
        building: seed.building,
        area: seed.area,
        floor: seed.floor ?? null,
        room: seed.room ?? null,
        landmark: seed.landmark ?? null,
        locationId: locationId ?? null,
        reportedById: userIds.get(seed.reporter)!,
        departmentId: departmentId ?? null,
        assignedToId: assigneeId ?? null,
        resolutionNote: seed.resolutionNote ?? null,
        rejectionReason: seed.rejectionReason ?? null,
        resolvedAt: seed.resolvedAt ?? null,
        createdAt: seed.createdAt,
        updatedAt: seed.updates.at(-1)?.at ?? seed.createdAt,
        updates: {
          create: seed.updates.map((update) => ({
            fromStatus: update.from,
            status: update.to,
            note: update.note,
            isInternal: update.internal ?? false,
            actorId: userIds.get(update.actor)!,
            createdAt: update.at,
          })),
        },
        assignments:
          seed.assignment && seed.assignee
            ? {
                create: {
                  staffId: userIds.get(seed.assignee)!,
                  assignedById: userIds.get("admin@campuspulse.demo")!,
                  dueDate: ago(-seed.assignment.dueInDays),
                  status: seed.assignment.status,
                  createdAt: seed.assignment.at,
                  completedAt: seed.assignment.status === "COMPLETED" ? seed.resolvedAt ?? seed.assignment.at : null,
                },
              }
            : undefined,
      },
    });
  }

  const adminId = userIds.get("admin@campuspulse.demo")!;
  const studentId = userIds.get("student@campuspulse.demo")!;
  const staffId = userIds.get("staff@campuspulse.demo")!;
  const issueLinks = new Map(
    (await prisma.issue.findMany({ select: { id: true, complaintId: true } })).map((issue: { id: string; complaintId: string }) => [
      issue.complaintId,
      issue.id,
    ]),
  );

  await prisma.notification.createMany({
    data: [
      {
        userId: studentId,
        type: "ISSUE_STATUS",
        title: "CP-2611-001 is in progress",
        body: "Ravi Kumar started work on the corridor tube light.",
        link: `/issues/${issueLinks.get("CP-2611-001")}`,
        createdAt: ago(0, 5),
      },
      {
        userId: studentId,
        type: "ISSUE_REPORTED",
        title: "Report received: CP-2611-004",
        body: "Your broken chair report is waiting for review.",
        link: `/issues/${issueLinks.get("CP-2611-004")}`,
        createdAt: ago(0, 7),
      },
      {
        userId: adminId,
        type: "ISSUE_REPORTED",
        title: "High-priority report: street light out",
        body: "CP-2611-010 was reported near the sports ground gate.",
        link: `/issues/${issueLinks.get("CP-2611-010")}`,
        createdAt: ago(0, 2),
      },
      {
        userId: adminId,
        type: "ISSUE_REPORTED",
        title: "New report: broken chair",
        body: "CP-2611-004 needs review.",
        link: `/issues/${issueLinks.get("CP-2611-004")}`,
        createdAt: ago(0, 7),
      },
      {
        userId: staffId,
        type: "ISSUE_ASSIGNED",
        title: "Assigned: CP-2611-001",
        body: "Tube light flickering in Block A corridor. Due tomorrow.",
        link: `/issues/${issueLinks.get("CP-2611-001")}`,
        createdAt: ago(1, 20),
      },
    ],
  });

  console.log(`Seeded ${departments.length} departments, ${locations.length} locations, ${users.length} users, ${issueSeeds.length} issues.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
