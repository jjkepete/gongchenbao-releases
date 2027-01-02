# 已导出旧表的读取和格式映射

输入是工程宝导出器产生的 UTF-8 JSON。调用 readExport(text, {rows, cols}) 检查格式标识、单元格数量、坐标与合并锚点。HTML 字段保留原文，显示前需由使用方清理。restoreLegacySheet 接受已经解析并校验范围的数字、公式、打印设置和下拉列表，原地写入目标表格。公式检查限定可使用的符号、函数和本表引用范围，公式语法仍由表格引擎处理。

两个实现文件源于工程宝自行开发的导出适配与格式还原逻辑。测试的两列合并单元格和选项均在内存构造。此模块处理明文导出包，读取原软件数据库、NR/BZ 封装及运行 ActiveX 控件属于其他流程。

用 Node.js 24 在仓库根目录运行 `node --test legacy-export/legacy-export.test.mjs`。[MIT 许可证](LICENSE)
