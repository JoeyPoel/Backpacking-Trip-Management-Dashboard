import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalDbClient, resetLocalDbCache } from "@/lib/local-db";

describe("VaccinationRecord local-db CRUD & persistence", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    resetLocalDbCache();
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("creates, updates, persists across cache reset, and deletes VaccinationRecord rows", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "trip-vac-test-"));
    tempDirs.push(dir);
    const storePath = path.join(dir, "trip-store.json");

    const db1 = createLocalDbClient(storePath);
    const trip = await db1.trip.create({
      data: {
        slug: "vac-test-trip",
        title: "Vac Test Trip",
        subtitle: "Test",
        regionLabel: "SEA",
        isActive: true,
      },
    });

    const created = await db1.vaccinationRecord.create({
      data: {
        tripId: trip.id,
        slug: "vac-test-hep-a",
        orderIndex: 1,
        name: "Hepatitis A",
        category: "VACCINE",
        priority: "CORE",
        dosesRequired: 1,
        dosesCompleted: 0,
        estimatedEur: 70,
        targetWindow: "May 2027",
        guidanceNote: "Core pre-trip shot.",
        isUserCreated: true,
      },
    });

    expect(created.status).toBe("NEEDED");
    expect(created.estimatedEur).toBe(70);

    const updated = await db1.vaccinationRecord.update({
      where: { id: created.id },
      data: {
        status: "COMPLETED",
        dosesCompleted: 1,
        actualPaidEur: 70,
        reimbursedEur: 70,
        clinicName: "GGD Hollands Noorden",
      },
    });
    expect(updated.status).toBe("COMPLETED");

    // Simulate server restart by clearing in-memory cache
    resetLocalDbCache();
    const db2 = createLocalDbClient(storePath);
    const loaded = await db2.vaccinationRecord.findUnique({ where: { id: created.id } });
    expect(loaded).not.toBeNull();
    expect(loaded?.status).toBe("COMPLETED");
    expect(loaded?.dosesCompleted).toBe(1);
    expect(loaded?.reimbursedEur).toBe(70);
    expect(loaded?.clinicName).toBe("GGD Hollands Noorden");

    await db2.vaccinationRecord.delete({ where: { id: created.id } });
    const afterDelete = await db2.vaccinationRecord.findUnique({ where: { id: created.id } });
    expect(afterDelete).toBeNull();
  });
});
