import test from "node:test";
import assert from "node:assert/strict";

import {
  EMPTY_WORKSPACE,
  WORKSPACE_STORAGE_KEY,
  loadWorkspaceState,
  resolveRecentProject,
  saveWorkspaceState,
} from "./workspace-state.mjs";

test("工作区恢复最近仍存在的工程", () => {
  const projects = [{ id: "P1", name: "一号" }, { id: "P2", name: "二号" }];
  assert.equal(resolveRecentProject(projects, { recentProjectIds: ["missing", "P2", "P1"] }).id, "P2");
  assert.equal(resolveRecentProject(projects, { recentProjectIds: ["missing"] }), null);
});

test("损坏的工作区存储回退为默认值", () => {
  const storage = { getItem: () => "{bad json" };
  assert.deepEqual(loadWorkspaceState(storage), { ...EMPTY_WORKSPACE });
});

test("工作区状态可以持久化并重新加载", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };
  const workspace = {
    name: "测试工作区",
    folders: [{ path: "example/project", name: "project" }],
    recentProjectIds: ["P2"],
  };
  saveWorkspaceState(workspace, storage);
  assert.equal(values.has(WORKSPACE_STORAGE_KEY), true);
  assert.deepEqual(loadWorkspaceState(storage), workspace);
});

import { resolveDocumentOperationTarget } from "./document-operation-target.mjs";
test("文档操作使用文档所属工程而不是当前工程", () => {
  const target = resolveDocumentOperationTarget({
    activeTab: { id: "doc-a", data: { project_id: "project-a" } },
    currentProject: { id: "project-b" },
  });

  assert.deepEqual(target, { projectId: "project-a", documentId: "doc-a" });
});

test("旧页签没有工程归属时兼容回退当前工程", () => {
  const target = resolveDocumentOperationTarget({
    activeTab: { id: "doc-legacy", data: {} },
    currentProject: { id: "project-current" },
  });

  assert.deepEqual(target, { projectId: "project-current", documentId: "doc-legacy" });
});


import { resolveWorkspaceChatScope, chatDomainFromScopeKey, CHAT_DOMAIN_SUPERVISION_DIARY } from "./agent-chat-scope.mjs";
test("工作区 Chat 作用域按项目、普通资料和两类日志划分", () => {
  assert.equal(resolveWorkspaceChatScope({ projectId: "P1", leftPanelMode: "project" }), "P1::documents");
  assert.equal(resolveWorkspaceChatScope({ projectId: "P1", leftPanelMode: "log", activeDiaryTab: "construction" }), "P1::diary:construction");
  assert.equal(resolveWorkspaceChatScope({ projectId: "P1", leftPanelMode: "log", activeDiaryTab: "supervision" }), "P1::diary:supervision");
  assert.equal(chatDomainFromScopeKey("P1::diary:supervision"), CHAT_DOMAIN_SUPERVISION_DIARY);
});

