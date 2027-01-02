export const WORKSPACE_STORAGE_KEY = "engdocs.workspace.v1";
export const EMPTY_WORKSPACE = Object.freeze({
  name: "默认工作区",
  folders: [],
  recentProjectIds: [],
});

export function loadWorkspaceState(storage) {
  try {
    const loaded = JSON.parse(storage?.getItem(WORKSPACE_STORAGE_KEY) || "{}");
    return {
      ...EMPTY_WORKSPACE,
      ...loaded,
      folders: Array.isArray(loaded.folders) ? loaded.folders : [],
      recentProjectIds: Array.isArray(loaded.recentProjectIds) ? loaded.recentProjectIds : [],
    };
  } catch {
    return { ...EMPTY_WORKSPACE };
  }
}

export function saveWorkspaceState(workspace, storage) {
  storage?.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(workspace || EMPTY_WORKSPACE));
}

export function resolveRecentProject(projects = [], workspace = EMPTY_WORKSPACE) {
  const byId = new Map((projects || []).map((project) => [project.id, project]));
  for (const projectId of workspace.recentProjectIds || []) {
    if (byId.has(projectId)) return byId.get(projectId);
  }
  return null;
}
