import test from "node:test";
import assert from "node:assert/strict";
import {activeXExportToPacket,validateActiveXCellExport} from "./cell51-activex.mjs";
import {localSheetFormula,restoreLegacySheet} from "./legacy-sheet-features.mjs";
import {readExport} from "./read-export.mjs";

const grid={rows:1,cols:2};
const cells=[1,2].map(col=>({row:1,col,c1:1,c2:2,r1:1,r2:1,value:"",note:""}));
test("合并单元格导出包可往返，含 BOM 的 JSON 也能读取",()=>{
  const packet=activeXExportToPacket(cells,"<html></html>",grid);
  assert.deepEqual(readExport("\ufeff"+JSON.stringify(packet),grid),packet);
});
test("拒绝不支持的格式、重复坐标和越界合并",()=>{
  assert.throws(()=>readExport('{"format":"unknown"}',grid));
  assert.throws(()=>validateActiveXCellExport([cells[0],cells[0]],grid));
  assert.throws(()=>validateActiveXCellExport([cells[0],{...cells[1],c2:3}],grid));
});
test("数字样式、打印设置、下拉选项和公式保持对应",()=>{
  const d=restoreLegacySheet({rowCount:2,columnCount:2,cellData:{}},{
    print:{orientation:"portrait"},warnings:[],numbers:[[0,0,12.5,"0.00"]],
    formulas:[[1,0,"=SUM(A1:B1)"],[1,1,"=Sheet2!A1"]],lists:[[0,1,0,1,["甲","乙"]]]
  });
  assert.equal(d.printSettings.orientation,"portrait");
  assert.equal(d.cellData[0][0].s.n.pattern,"0.00");
  assert.equal(d.cellData[1][0].f,"=SUM(A1:B1)");
  assert.deepEqual(d.cellMeta[0][1].choices,["甲","乙"]);
  assert.equal(d.cellMeta[1][1].unresolvedFormula,true);
  assert.equal(localSheetFormula("=A3+1",2,2),false);
});
