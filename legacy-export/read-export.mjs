import {activeXExportToPacket} from "./cell51-activex.mjs";

// 工程宝导出器写出的 UTF-8 JSON。调用方提供原表的行数和列数。
export function readExport(text, shape) {
  const packet = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (packet?.format !== "cell51-export/v1") throw Error("未知的导出格式");
  return activeXExportToPacket(packet.cells, packet.html, shape);
}
