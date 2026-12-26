/**
 * Server-only singleton wrapper around the storage backends in src/lib/store-impl.ts.
 */
import "server-only";
import { createStore, isPersistentStoreConfigured, type Store, type StoredReport } from "../store-impl";

export { isPersistentStoreConfigured, type Store, type StoredReport };

let store: Store | null = null;

export function getStore(): Store {
  if (!store) store = createStore(process.env);
  return store;
}
