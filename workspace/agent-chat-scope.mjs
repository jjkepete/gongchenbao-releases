export const CHAT_DOMAIN_DOCUMENTS = "documents";
export const CHAT_DOMAIN_CONSTRUCTION_DIARY = "diary:construction";
export const CHAT_DOMAIN_SUPERVISION_DIARY = "diary:supervision";

export function normalizeDiaryKind(kind) {
  return kind === "supervision" ? "supervision" : "construction";
}

export function chatDomainForDiary(kind) {
  return normalizeDiaryKind(kind) === "supervision"
    ? CHAT_DOMAIN_SUPERVISION_DIARY
    : CHAT_DOMAIN_CONSTRUCTION_DIARY;
}

export function buildChatScopeKey(projectId, domain = CHAT_DOMAIN_DOCUMENTS) {
  return `${String(projectId || "no-project")}::${String(domain || CHAT_DOMAIN_DOCUMENTS)}`;
}

export function chatDomainFromScopeKey(scopeKey) {
  const separator = String(scopeKey || "").indexOf("::");
  return separator >= 0
    ? String(scopeKey).slice(separator + 2) || CHAT_DOMAIN_DOCUMENTS
    : CHAT_DOMAIN_DOCUMENTS;
}

export function isDiaryChatDomain(domain) {
  return domain === CHAT_DOMAIN_CONSTRUCTION_DIARY || domain === CHAT_DOMAIN_SUPERVISION_DIARY;
}

export function isDiaryChatScope(scopeKey) {
  return isDiaryChatDomain(chatDomainFromScopeKey(scopeKey));
}

export function resolveWorkspaceChatScope({
  projectId,
  leftPanelMode = "project",
  activeDiaryTab = "construction",
} = {}) {
  const domain = leftPanelMode === "log" || leftPanelMode === "diary"
    ? chatDomainForDiary(activeDiaryTab)
    : CHAT_DOMAIN_DOCUMENTS;
  return buildChatScopeKey(projectId, domain);
}