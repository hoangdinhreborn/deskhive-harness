import type { ResourceItem } from '../types/workspace';

const storageKey = (projectId: string) => 'deskhive:excluded-sources:' + projectId;
const exclusions = new Map<string, Set<string>>();

export function canSelectSource(resource: ResourceItem) {
  return resource.type !== 'mail' || !['queued', 'processing'].includes(resource.processingStatus || '');
}

function excludedIds(projectId: string) {
  const cached = exclusions.get(projectId);
  if (cached) return cached;
  const ids = new Set<string>();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(projectId)) || '[]');
    if (Array.isArray(saved)) for (const id of saved) if (typeof id === 'string') ids.add(id);
  } catch { /* Storage may be unavailable in private browsing. */ }
  exclusions.set(projectId, ids);
  return ids;
}

export function isSourceSelected(projectId: string, resource: ResourceItem) {
  return canSelectSource(resource) && !excludedIds(projectId).has(resource.id);
}

export function changeSelection(projectId: string, resources: ResourceItem[], selected: boolean, id?: string) {
  const excluded = excludedIds(projectId);
  const updated = resources.map(resource => {
    if ((id && resource.id !== id) || !canSelectSource(resource)) return resource;
    if (selected) excluded.delete(resource.id);
    else excluded.add(resource.id);
    return { ...resource, selected };
  });
  try {
    if (excluded.size) localStorage.setItem(storageKey(projectId), JSON.stringify([...excluded]));
    else localStorage.removeItem(storageKey(projectId));
  } catch { /* Keep the selection in memory for this session. */ }
  return updated;
}
