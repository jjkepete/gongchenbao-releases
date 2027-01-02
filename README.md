# 工程宝

工程宝是一款 Windows x64 工程资料管理桌面软件，用于整理工程文件、填写表格、编制文档及核对资料。

**[下载工程宝 1.0.1-beta.5 Windows x64 安装包](https://github.com/jjkepete/gongchenbao-releases/releases/download/v1.0.1-beta.5/Engdocs-1.0.1-beta.5-x64-Setup.exe)** · [版本记录与校验文件](https://github.com/jjkepete/gongchenbao-releases/releases)

## 首次使用

1. 下载并运行上方 EXE，按安装向导完成安装。此版本供公开测试，Windows 发布者签名状态为未签名。可从对应 Release 下载 SHA256SUMS.txt，与安装包的 SHA-256 比对。
2. 打开工程宝，先新建一个练习工程，从「帮助 → 使用说明」查看导入、填表和导出的操作。也可以在工程助手里输入 `/帮助 自动填表`。
3. 基础编辑、数据库和内置知识库随包提供。需要语音输入时，再从设置下载相应模型。

## 更新已有版本

beta.4 及以后可点「帮助 → 检查更新」，下载校验完成后保存资料、结束任务并确认安装。更早版本请备份工程、退出软件，手动运行新版安装包并沿用原安装目录。

离线电脑可从同一个 Release 下载 EXE 和 latest.json，放在同一目录后点「导入离线更新」，选择清单完成校验。

## 用户交流

工程宝用户交流 QQ 群 **479648341**。欢迎在 GitHub 点 Star。反馈时请提供软件版本和复现步骤，工程资料和密钥请勿公开上传。

## 开源模块

[工程宝更新模块与配套测试](./update/)使用 [MIT 许可证](./update/LICENSE)。在 Node.js 24 环境下运行 `node --test update/app-update.test.mjs` 即可验证。

[工程工作区与文档定位](./workspace/)提供工程恢复、文档定位和日记会话分区工具，采用 MIT 许可证。

[实时听写音频流](./dictation-stream/)提供单声道音频分帧、预览回调、取消和收尾处理，采用 MIT 许可证。

[旧表导出包与格式映射](./legacy-export/)提供明文导出包校验、合并单元格检查与已解析工作表的格式还原，采用 MIT 许可证。

[语音模型与运行库许可](./third-party/voice.md)列出各模型的上游、固定版本与分发条件。
