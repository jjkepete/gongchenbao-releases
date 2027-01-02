# 工程工作区与文档定位

workspace-state.mjs 通过调用方传入的存储对象保存工作区，恢复最近仍存在的工程。agent-chat-scope.mjs 按工程和资料类型生成会话键，区分普通文档、施工日记和监理日志。document-operation-target.mjs 解析活动标签对应的工程与文档，兼容早期标签格式。

在 Node.js 24 下，从仓库根目录运行 `node --test workspace/workspace.test.mjs`。测试使用内存存储。

[MIT 许可证](LICENSE)
