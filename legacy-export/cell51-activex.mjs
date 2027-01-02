/** Validate the cell packet emitted by the legacy CellCtrl5 ActiveX host. */
export function validateActiveXCellExport(cells, { rows = 25, cols = 21 } = {}) {
  if (!Array.isArray(cells) || cells.length !== rows * cols) throw new Error("ActiveX 单元格数量与表格范围不一致");
  const seen = new Set();
  for (const cell of cells) {
    for (const key of ["row", "col", "c1", "r1", "c2", "r2"]) {
      if (!Number.isSafeInteger(cell?.[key])) throw new Error(`ActiveX 坐标无效: ${key}`);
    }
    if (cell.row < 1 || cell.row > rows || cell.col < 1 || cell.col > cols ||
        cell.c1 < 1 || cell.c1 > cell.col || cell.c2 < cell.col || cell.c2 > cols ||
        cell.r1 < 1 || cell.r1 > cell.row || cell.r2 < cell.row || cell.r2 > rows) {
      throw new Error(`ActiveX 坐标越界: ${cell.row},${cell.col}`);
    }
    const key = `${cell.row}:${cell.col}`;
    if (seen.has(key)) throw new Error(`ActiveX 坐标重复: ${key}`);
    seen.add(key);
    if (typeof cell.value !== "string" || typeof cell.note !== "string") throw new Error(`ActiveX 单元格文本无效: ${key}`);
    const anchor = cells.find(item => item.row === cell.r1 && item.col === cell.c1);
    if (!anchor || anchor.c1 !== cell.c1 || anchor.r1 !== cell.r1 || anchor.c2 !== cell.c2 || anchor.r2 !== cell.r2) {
      throw new Error(`ActiveX 合并范围不一致: ${key}`);
    }
  }
  return { rows, cols, cellCount: cells.length, verified: true };
}

export function activeXExportToPacket(cells, html, options = {}) {
  validateActiveXCellExport(cells, options);
  if (typeof html !== "string" || !html.includes("<html")) throw new Error("ActiveX HTML 正文无效");
  return { format: "cell51-export/v1", cells, html };
}
