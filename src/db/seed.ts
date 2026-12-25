import { db, pool } from "./index";
import {
  branches,
  holidays,
  levels,
  organization,
  packages,
  programs,
  promos,
  rooms,
} from "./schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding BimbelKids OS database (idempotent)...");

  // 1. Organization (Better Auth) & Branches
  await db
    .insert(organization)
    .values([
      { id: "org-kemang", name: "BimbelKids Kemang", slug: "kemang" },
      { id: "org-dago", name: "BimbelKids Dago", slug: "dago" },
    ])
    .onConflictDoNothing();

  await db
    .insert(branches)
    .values([
      {
        organizationId: "org-kemang",
        code: "JKT01",
        slug: "kemang",
        name: "BimbelKids Kemang",
        city: "Jakarta Selatan",
        address: "Jl. Kemang Timur No. 42, Jakarta Selatan",
        phoneWa: "+6281299001122",
        timezone: "Asia/Jakarta",
        lateThresholdMinutes: 15,
        rescheduleCutoffHours: 6,
        operatingHours: "Senin–Sabtu · 08.00–20.00 WIB",
      },
      {
        organizationId: "org-dago",
        code: "BDG01",
        slug: "dago",
        name: "BimbelKids Dago",
        city: "Bandung",
        address: "Jl. Ir. H. Juanda No. 118, Bandung",
        phoneWa: "+6281388002211",
        timezone: "Asia/Jakarta",
        lateThresholdMinutes: 15,
        rescheduleCutoffHours: 6,
        operatingHours: "Senin–Sabtu · 08.30–19.30 WIB",
      },
    ])
    .onConflictDoNothing();

  const [kemang] = await db.select().from(branches).where(eq(branches.code, "JKT01"));
  const [dago] = await db.select().from(branches).where(eq(branches.code, "BDG01"));

  if (kemang && dago) {
    await db
      .insert(rooms)
      .values([
        { branchId: kemang.id, name: "Ruang Pelangi", capacity: 8, floor: "Lantai 1" },
        { branchId: kemang.id, name: "Ruang Bintang", capacity: 6, floor: "Lantai 1" },
        { branchId: kemang.id, name: "Ruang Awan", capacity: 10, floor: "Lantai 2" },
        { branchId: dago.id, name: "Ruang Cempaka", capacity: 8, floor: "Lantai 1" },
        { branchId: dago.id, name: "Ruang Anggrek", capacity: 6, floor: "Lantai 2" },
      ])
      .onConflictDoNothing();
  }

  // 2. Programs & Levels
  const existingPrograms = await db.select().from(programs);
  if (existingPrograms.length === 0 && kemang) {
    const insertedPrograms = await db
      .insert(programs)
      .values([
        {
          branchId: null,
          name: "Calistung Ceria",
          shortDesc: "Membaca, menulis, berhitung awal untuk PAUD & TK.",
          ageMin: 4,
          ageMax: 7,
        },
        {
          branchId: null,
          name: "English Kids Fun",
          shortDesc: "Phonics, kosakata harian & speaking anak.",
          ageMin: 6,
          ageMax: 12,
        },
        {
          branchId: null,
          name: "Matematika Logika SD",
          shortDesc: "Konsep hitung, soal cerita & penalaran SD.",
          ageMin: 7,
          ageMax: 12,
        },
      ])
      .returning();

    const cal = insertedPrograms[0];
    const eng = insertedPrograms[1];
    const math = insertedPrograms[2];

    if (cal && eng && math) {
      const insertedLevels = await db
        .insert(levels)
        .values([
          { programId: cal.id, code: "CAL-1", name: "Calistung Pemula (A)", sortOrder: 1 },
          { programId: cal.id, code: "CAL-2", name: "Calistung Lancar (B)", sortOrder: 2 },
          { programId: eng.id, code: "ENG-1", name: "English Starter", sortOrder: 1 },
          { programId: eng.id, code: "ENG-2", name: "English Explorer", sortOrder: 2 },
          { programId: math.id, code: "MAT-1", name: "Matematika SD Dasar", sortOrder: 1 },
          { programId: math.id, code: "MAT-2", name: "Matematika SD Lanjut", sortOrder: 2 },
        ])
        .returning();

      await db
        .insert(packages)
        .values([
          {
            branchId: kemang.id,
            programId: cal.id,
            levelId: insertedLevels[0]?.id ?? null,
            name: "Paket Kuota 8 Sesi",
            type: "session_quota",
            priceIdr: 640_000,
            registrationFeeIdr: 150_000,
            sessionCount: 8,
            validDays: 45,
            maxCarryOverSessions: 1,
            maxExcusedReschedule: 2,
          },
          {
            branchId: kemang.id,
            programId: eng.id,
            levelId: insertedLevels[2]?.id ?? null,
            name: "Paket Kuota 12 Sesi",
            type: "session_quota",
            priceIdr: 900_000,
            registrationFeeIdr: 150_000,
            sessionCount: 12,
            validDays: 60,
            maxCarryOverSessions: 2,
            maxExcusedReschedule: 2,
          },
          {
            branchId: kemang.id,
            programId: math.id,
            levelId: null,
            name: "Kelas Rutin Bulanan (2x/minggu)",
            type: "recurring_term",
            priceIdr: 550_000,
            registrationFeeIdr: 100_000,
            sessionCount: 8,
            validDays: 30,
            maxCarryOverSessions: 0,
            maxExcusedReschedule: 1,
            deductOnLate: false,
          },
        ])
        .onConflictDoNothing();
    }
  }

  // 3. Holidays & Promos
  await db
    .insert(holidays)
    .values([
      { branchId: null, date: "2026-12-25", name: "Hari Raya Natal" },
      { branchId: null, date: "2027-01-01", name: "Tahun Baru Masehi" },
    ])
    .onConflictDoNothing();

  await db
    .insert(promos)
    .values([
      {
        code: "SAUDARA10",
        title: "Diskon Kakak-Adik (Sibling)",
        discountAmountIdr: 50_000,
        quota: 50,
        validUntil: "2027-06-30",
      },
      {
        code: "EARLY2027",
        title: "Daftar Awal Tahun Ajaran",
        discountAmountIdr: 100_000,
        quota: 40,
        validUntil: "2027-01-31",
      },
    ])
    .onConflictDoNothing();

  console.log("Seed complete.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
