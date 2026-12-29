import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalDbClient, resetLocalDbCache } from "@/lib/local-db";

const tempDirs: string[] = [];

function makeTempStorePath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sea-local-db-test-"));
  tempDirs.push(dir);
  return path.join(dir, "trip-store.json");
}

afterEach(() => {
  resetLocalDbCache();
  for (const dir of tempDirs.splice(0, tempDirs.length)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("Local JSON file store (zero-database persistence)", () => {
  it("persists create/update/delete across cache reset simulating app restart", async () => {
    const storePath = makeTempStorePath();
    const db1 = createLocalDbClient(storePath);

    const trip = await db1.trip.create({
      data: {
        slug: "test-trip",
        title: "Test Trip",
        subtitle: "Zero DB test",
        regionLabel: "SEA",
      },
    });

    const todo = await db1.todoTask.create({
      data: {
        tripId: trip.id,
        slug: "test-todo-1",
        orderIndex: 1,
        title: "Pack rain jacket",
        description: "Lightweight shell",
        phase: "PACKING_AND_FINANCE",
        windowLabel: "Jul 2027",
      },
    });

    await db1.todoTask.update({
      where: { id: todo.id },
      data: { status: "DONE", bookingRef: "ABC123" },
    });

    // Simulate full process restart: clear RAM cache and open a fresh client
    resetLocalDbCache();
    const db2 = createLocalDbClient(storePath);
    const reloaded = await db2.todoTask.findUnique({ where: { id: todo.id } });
    expect(reloaded?.status).toBe("DONE");
    expect(reloaded?.bookingRef).toBe("ABC123");
    expect(reloaded?.createdAt).toBeInstanceOf(Date);

    await db2.todoTask.delete({ where: { id: todo.id } });
    resetLocalDbCache();
    const db3 = createLocalDbClient(storePath);
    expect(await db3.todoTask.findUnique({ where: { id: todo.id } })).toBeNull();
  });

  it("supports in, not, orderBy array, nested include, _count, and _max", async () => {
    const storePath = makeTempStorePath();
    const db = createLocalDbClient(storePath);

    const trip = await db.trip.create({
      data: {
        slug: "query-trip",
        title: "Query Trip",
        subtitle: "Testing operators",
        regionLabel: "Asia",
      },
    });

    const stage = await db.countryStage.create({
      data: {
        tripId: trip.id,
        slug: "stage-th",
        countryCode: "TH",
        name: "Thailand",
        orderIndex: 1,
        entryDate: "2027-07-06",
        exitDate: "2027-07-22",
        nights: 16,
        inclusiveCalendarDays: 17,
        inclusiveCalendarDays73: 17,
        visaType: "Visa-Free",
        visaLimitDays: 30,
        visaLimitDays73: 30,
        arrivalCardName: "TDAC",
        arrivalCardUrl: "https://tdac.immigration.go.th/",
        arrivalCardWindow: "72h",
        dailyLivingRateEur: 30,
        atmRules: "250 THB Visa",
        criticalCaveats: "Bring cash",
      },
    });

    await db.itineraryStop.createMany({
      data: [
        {
          tripId: trip.id,
          slug: "stop-a",
          stageId: stage.id,
          orderIndex: 2,
          title: "Stop A",
          location: "Bangkok",
          category: "CITY_CULTURE",
          startDate: "2027-07-06",
          endDate: "2027-07-09",
          nights: 3,
          nights73: 3,
          timezone: "Asia/Bangkok",
          recommendedHostelsJson: "[]",
          priceRangeNote: "€15",
          operationalWarningsJson: "[]",
        },
        {
          tripId: trip.id,
          slug: "stop-b",
          stageId: stage.id,
          orderIndex: 1,
          title: "Stop B",
          location: "Khao Sok",
          category: "JUNGLE_NATURE",
          startDate: "2027-07-11",
          endDate: "2027-07-14",
          nights: 3,
          nights73: 3,
          timezone: "Asia/Bangkok",
          recommendedHostelsJson: "[]",
          priceRangeNote: "€20",
          operationalWarningsJson: "[]",
        },
      ],
    });

    const found = await db.itineraryStop.findMany({
      where: { tripId: trip.id, slug: { in: ["stop-a", "stop-b"] } },
      orderBy: [{ orderIndex: "asc" }],
      include: { stage: true },
    });
    expect(found.map((s) => s.slug)).toEqual(["stop-b", "stop-a"]);
    expect(found[0]?.stage.countryCode).toBe("TH");

    const notB = await db.itineraryStop.findMany({
      where: { tripId: trip.id, slug: { not: "stop-b" } },
    });
    expect(notB.map((s) => s.slug)).toEqual(["stop-a"]);

    const tripWithCount = await db.trip.findUnique({
      where: { id: trip.id },
      include: { _count: { select: { stops: true, stages: true } } },
    });
    expect(tripWithCount?._count.stops).toBe(2);
    expect(tripWithCount?._count.stages).toBe(1);

    const maxOrder = await db.itineraryStop.aggregate({
      where: { tripId: trip.id },
      _max: { orderIndex: true },
    });
    expect(maxOrder._max.orderIndex).toBe(2);
  });

  it("rolls back $transaction on error and cascades deletes on trip.delete", async () => {
    const storePath = makeTempStorePath();
    const db = createLocalDbClient(storePath);

    const trip = await db.trip.create({
      data: {
        slug: "tx-trip",
        title: "TX Trip",
        subtitle: "Rollback test",
        regionLabel: "SEA",
        isActive: false,
      },
    });

    await db.tripNote.create({
      data: {
        tripId: trip.id,
        slug: "note-1",
        title: "Keep me",
        content: "Original",
      },
    });

    await expect(
      db.$transaction(async (tx) => {
        await tx.trip.update({ where: { id: trip.id }, data: { isActive: true } });
        throw new Error("Simulated failure");
      }),
    ).rejects.toThrow("Simulated failure");

    const afterRollback = await db.trip.findUnique({ where: { id: trip.id } });
    expect(afterRollback?.isActive).toBe(false);

    await db.trip.delete({ where: { id: trip.id } });
    expect(await db.tripNote.count({ where: { tripId: trip.id } })).toBe(0);
  });

  it("keeps secondary indexes consistent across slug updates, dayId joins, and failed tx creates", async () => {
    const storePath = makeTempStorePath();
    const db = createLocalDbClient(storePath);

    const trip = await db.trip.create({
      data: {
        slug: "idx-trip",
        title: "Index Trip",
        subtitle: "Testing secondary indexes",
        regionLabel: "SEA",
      },
    });

    const stage = await db.countryStage.create({
      data: {
        tripId: trip.id,
        slug: "idx-stage",
        countryCode: "VN",
        name: "Vietnam",
        orderIndex: 1,
        entryDate: "2027-09-09",
        exitDate: "2027-09-29",
        nights: 20,
        inclusiveCalendarDays: 21,
        inclusiveCalendarDays73: 21,
        visaType: "Visa-Free",
        visaLimitDays: 45,
        visaLimitDays73: 45,
        arrivalCardName: "None",
        arrivalCardUrl: "https://evisa.xuatnhapcanh.gov.vn/",
        arrivalCardWindow: "On arrival",
        dailyLivingRateEur: 25,
        atmRules: "TPBank",
        criticalCaveats: "Typhoon check",
      },
    });

    const stop = await db.itineraryStop.create({
      data: {
        tripId: trip.id,
        slug: "idx-stop",
        stageId: stage.id,
        orderIndex: 1,
        title: "Hanoi",
        location: "Hanoi",
        category: "CITY_CULTURE",
        startDate: "2027-09-23",
        endDate: "2027-09-25",
        nights: 2,
        nights73: 2,
        timezone: "Asia/Ho_Chi_Minh",
        recommendedHostelsJson: "[]",
        priceRangeNote: "€10",
        operationalWarningsJson: "[]",
      },
    });

    const day = await db.itineraryDay.create({
      data: {
        tripId: trip.id,
        slug: "idx-day-1",
        stopId: stop.id,
        dayNumber: 1,
        date: "2027-09-23",
        dayOfWeek: "Thu",
        title: "Arrive Hanoi",
        summary: "Old Quarter",
        countryCode: "VN",
        timezone: "Asia/Ho_Chi_Minh",
      },
    });

    await db.dayActivity.create({
      data: {
        slug: "idx-act-1",
        dayId: day.id,
        orderIndex: 1,
        title: "Egg coffee",
        category: "SIGHT",
      },
    });

    // Indexed slug lookup + nested relation join
    const bySlug = await db.itineraryDay.findUnique({
      where: { slug: "idx-day-1" },
      include: { activities: true, stop: true },
    });
    expect(bySlug?.stop.slug).toBe("idx-stop");
    expect(bySlug?.activities).toHaveLength(1);

    // Updating slug invalidates old slug index immediately
    await db.itineraryStop.update({
      where: { id: stop.id },
      data: { slug: "idx-stop-renamed" },
    });
    expect(await db.itineraryStop.findUnique({ where: { slug: "idx-stop" } })).toBeNull();
    expect((await db.itineraryStop.findUnique({ where: { slug: "idx-stop-renamed" } }))?.id).toBe(
      stop.id,
    );

    // Creating a row inside a rolled-back transaction must not leak into indexes
    await expect(
      db.$transaction(async (tx) => {
        await tx.tripNote.create({
          data: {
            tripId: trip.id,
            slug: "ghost-note",
            title: "Should vanish",
            content: "Rollback me",
          },
        });
        expect((await tx.tripNote.findUnique({ where: { slug: "ghost-note" } }))?.title).toBe(
          "Should vanish",
        );
        throw new Error("Force rollback");
      }),
    ).rejects.toThrow("Force rollback");

    expect(await db.tripNote.findUnique({ where: { slug: "ghost-note" } })).toBeNull();
    expect(await db.tripNote.count({ where: { tripId: trip.id } })).toBe(0);
  });
});
