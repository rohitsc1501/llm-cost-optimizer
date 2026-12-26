/**
 * Pure storage implementations (MemoryStore for local dev/tests, SupabaseStore for production).
 * Re-exported behind `server-only` in src/lib/server/store.ts so client bundles can never import it,
 * while unit tests can import and test both backends directly.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ReportResult } from "./engine";
import type { WorkloadLine, LeadInput } from "./schema";

export interface StoredReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  result: ReportResult;
}

export interface Store {
  saveReport(r: StoredReport): Promise<void>;
  getReport(id: string): Promise<StoredReport | null>;
  saveLead(lead: Omit<LeadInput, "website">): Promise<void>;
  /** Record an event for rate limiting and return how many happened in the window (including this one). */
  hit(key: string, windowMs: number): Promise<number>;
  addLlmSpend(usd: number): Promise<void>;
  llmSpendToday(): Promise<number>;
}

const today = () => new Date().toISOString().slice(0, 10);

export class MemoryStore implements Store {
  private reports = new Map<string, StoredReport>();
  private leads: unknown[] = [];
  private events = new Map<string, number[]>();
  private spend = new Map<string, number>();

  async saveReport(r: StoredReport) {
    this.reports.set(r.id, r);
  }
  async getReport(id: string) {
    return this.reports.get(id) ?? null;
  }
  async saveLead(lead: Omit<LeadInput, "website">) {
    this.leads.push({ ...lead, createdAt: new Date().toISOString() });
  }
  async hit(key: string, windowMs: number) {
    const now = Date.now();
    const list = (this.events.get(key) ?? []).filter((t) => t > now - windowMs);
    list.push(now);
    this.events.set(key, list);
    return list.length;
  }
  async addLlmSpend(usd: number) {
    this.spend.set(today(), (this.spend.get(today()) ?? 0) + usd);
  }
  async llmSpendToday() {
    return this.spend.get(today()) ?? 0;
  }
}

export class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}

  async saveReport(r: StoredReport) {
    const { error } = await this.db
      .from("reports")
      .insert({ id: r.id, created_at: r.createdAt, lines: r.lines, result: r.result });
    if (error) throw new Error(`saveReport: ${error.message}`);
  }

  async getReport(id: string) {
    const { data, error } = await this.db
      .from("reports")
      .select("id, created_at, lines, result")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`getReport: ${error.message}`);
    if (!data) return null;
    return { id: data.id, createdAt: data.created_at, lines: data.lines, result: data.result } as StoredReport;
  }

  async saveLead(lead: Omit<LeadInput, "website">) {
    const { error } = await this.db.from("leads").insert({
      report_id: lead.reportId,
      email: lead.email,
      company: lead.company || null,
      role: lead.role || null,
      spend_band: lead.spendBand ?? null,
      kind: lead.kind,
    });
    if (error) throw new Error(`saveLead: ${error.message}`);
  }

  async hit(key: string, windowMs: number) {
    const since = new Date(Date.now() - windowMs).toISOString();
    const { error: insErr } = await this.db.from("rate_events").insert({ key });
    if (insErr) throw new Error(`rate insert: ${insErr.message}`);
    const { count, error } = await this.db
      .from("rate_events")
      .select("id", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", since);
    if (error) throw new Error(`rate count: ${error.message}`);
    return count ?? 0;
  }

  async addLlmSpend(usd: number) {
    const { error } = await this.db.rpc("add_llm_spend", { p_day: today(), p_usd: usd });
    if (error) throw new Error(`addLlmSpend: ${error.message}`);
  }

  async llmSpendToday() {
    const { data, error } = await this.db.from("llm_spend").select("usd").eq("day", today()).maybeSingle();
    if (error) throw new Error(`llmSpendToday: ${error.message}`);
    return Number(data?.usd ?? 0);
  }
}

export interface StoreEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  NODE_ENV?: string;
}

export function isPersistentStoreConfigured(env: StoreEnv = process.env): boolean {
  return Boolean(env.SUPABASE_URL?.trim() && env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function createStore(env: StoreEnv = process.env): Store {
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (url && key) {
    // We only use PostgREST/RPC (never Realtime); avoid @supabase/realtime-js throwing on Node 20 without global WebSocket.
    const realtime =
      typeof globalThis.WebSocket === "undefined"
        ? { transport: class NoopWebSocket {} as unknown as typeof WebSocket }
        : undefined;
    return new SupabaseStore(createClient(url, key, { auth: { persistSession: false }, ...(realtime ? { realtime } : {}) }));
  }
  if (env.NODE_ENV === "production") {
    console.warn("[store] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — persistent report storage is unavailable.");
  }
  return new MemoryStore();
}
