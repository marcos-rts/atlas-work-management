import { api } from "./client";

export type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type CatalogInput = { name: string; description?: string | null };
export type CatalogKind = "categories" | "types";

export async function listCatalog(kind: CatalogKind) {
  return (await api.get<{ data: CatalogItem[] }>(`/api/catalogs/${kind}`)).data;
}

export async function createCatalog(kind: CatalogKind, payload: CatalogInput) {
  return api.post<{ id: string }>(`/api/catalogs/${kind}`, payload);
}

export async function updateCatalog(kind: CatalogKind, id: string, payload: CatalogInput) {
  return api.patch<{ updated: boolean }>(`/api/catalogs/${kind}/${id}`, payload);
}

export async function deleteCatalog(kind: CatalogKind, id: string) {
  return api.del(`/api/catalogs/${kind}/${id}`);
}
