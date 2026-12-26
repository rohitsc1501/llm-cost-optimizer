import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateReport } from "../src/lib/engine";
import { defaultLine } from "../src/lib/schema";
import {
  MemoryStore,
  SupabaseStore,
  createStore,
  isPersistentStoreConfigured,
  type StoredReport,
} from "../src/lib/store-impl";

function sampleReport(id = "rep_test_1"): StoredReport {
  const lines = [defaultLine("line-1")];
  return {
    id,
    createdAt: "2026-12-26T12:00:00.000Z",
    lines,
    result: calculateReport(lines),
  };
}

/** Minimal in-memory SupabaseClient stub exercising the exact table/column contract of SupabaseStore. */
function makeFakeSupabaseClient() {
  const reports = new Map<string, { id: string; created_at: string; lines: unknown; result: unknown }>();

  const client = {
    from(table: string) {
      if (table !== "reports") throw new Error(`Unexpected table: ${table}`);
      return {
        async insert(row: { id: string; created_at: string; lines: unknown; result: unknown }) {
          if (reports.has(row.id)) return { error: { message: "duplicate key" } };
          reports.set(row.id, row);
          return { error: null };
        },
        select(_cols: string) {
          return {
            eq(col: string, val: string) {
              if (col !== "id") throw new Error(`Unexpected filter column: ${col}`);
              return {
                async maybeSingle() {
                  return { data: reports.get(val) ?? null, error: null };
                },
              };
            },
          };
        },
      };
    },
  };

  return client as unknown as SupabaseClient;
}

describe("report store backends", () => {
  it("MemoryStore writes and reads back a report, and returns null for unknown IDs", async () => {
    const store = new MemoryStore();
    const report = sampleReport("mem_1");

    await store.saveReport(report);
    const loaded = await store.getReport("mem_1");
    expect(loaded).toEqual(report);

    const missing = await store.getReport("does_not_exist");
    expect(missing).toBeNull();
  });

  it("SupabaseStore writes and reads back a report via the reports table, and returns null for unknown IDs", async () => {
    const store = new SupabaseStore(makeFakeSupabaseClient());
    const report = sampleReport("supa_1");

    await store.saveReport(report);
    const loaded = await store.getReport("supa_1");
    expect(loaded).toEqual(report);

    const missing = await store.getReport("missing_id");
    expect(missing).toBeNull();
  });

  it("isPersistentStoreConfigured and createStore select the right backend from env", () => {
    expect(isPersistentStoreConfigured({})).toBe(false);
    expect(isPersistentStoreConfigured({ SUPABASE_URL: "https://example.supabase.co" })).toBe(false);
    expect(
      isPersistentStoreConfigured({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      }),
    ).toBe(true);

    expect(createStore({ NODE_ENV: "development" })).toBeInstanceOf(MemoryStore);
    expect(
      createStore({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
        NODE_ENV: "production",
      }),
    ).toBeInstanceOf(SupabaseStore);
  });
});
