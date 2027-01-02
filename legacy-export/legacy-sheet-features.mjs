// Deliberately allow only local arithmetic, A1 references and common aggregates.
// Never reactivate external links, workbook names or calls to arbitrary functions.
export function localSheetFormula(value, rows, columns) {
  if (typeof value !== "string" || !value.startsWith("=") || value.length > 1024) return false;
  const formula = value.slice(1).toUpperCase();
  if (!formula.trim()) return false;
  const tokens = /\s+|(?:SUM|AVERAGE|MIN|MAX|COUNT|ROUND|ABS)(?=\()|\$?([A-Z]{1,3})\$?([1-9]\d{0,6})|\d+(?:\.\d+)?|[()+*/^%,:-]/y;
  let index=0, match;
  while ((match=tokens.exec(formula))) {
    if (match[1]) {
      const col=[...match[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
      if (col>columns || Number(match[2])>rows) return false;
    }
    index=tokens.lastIndex;
  }
  return index===formula.length;
}

function address(r,c) {
  let letters="";
  for(let i=c+1;i>0;i=Math.floor((i-1)/26)) letters=String.fromCharCode(65+(i-1)%26)+letters;
  return letters+(r+1);
}

export function restoreLegacySheet(data, features) {
  if (!features) return data;
  const meta=(r,c)=>((data.cellMeta[r]??={})[c]??={});
  const cell=(r,c)=>((data.cellData[r]??={})[c]??={});
  data.cellMeta??={};
  data.printSettings={...data.printSettings,...features.print};
  const warnings=[...features.warnings];
  for(const [r,c,value,format] of features.numbers) {
    const target=cell(r,c);
    target.v=value;
    target.t=2;
    if(format!=="General") target.s={...target.s,n:{pattern:format}};
  }
  for(const [r,c,formula] of features.formulas) {
    const target=cell(r,c);
    delete target.v;
    delete target.t;
    if(localSheetFormula(formula,data.rowCount,data.columnCount)) {
      target.f=formula;
    } else {
      warnings.push(address(r,c)+" 跨表或暂不支持的公式已留空，请核对原件");
      meta(r,c).unresolvedFormula=true;
    }
  }
  for (const [r1,c1,r2,c2,choices] of features.lists) {
    for (let r=r1;r<=r2;r++) for(let c=c1;c<=c2;c++) meta(r,c).choices=choices;
  }
  if(warnings.length) data.legacyImportWarnings=warnings;
  return data;
}
