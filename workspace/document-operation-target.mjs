function firstText(...values) {
  for (const value of values) {
    const text = String(value || "").trim();
    if (text) return text;
  }
  return "";
}

export function resolveDocumentOperationTarget({ activeTab, currentProject } = {}) {
  const documentId = firstText(activeTab?.id, activeTab?.data?.id);
  const projectId = firstText(
    activeTab?.project_id,
    activeTab?.projectId,
    activeTab?.data?.project_id,
    activeTab?.data?.projectId,
    currentProject?.id,
  );

  if (!documentId) throw new Error("当前没有可操作的文档");
  if (!projectId) throw new Error("无法确定文档所属工程，请从工程文件树重新打开文档");
  return { projectId, documentId };
}
