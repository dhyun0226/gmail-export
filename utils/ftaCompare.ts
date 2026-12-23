import type * as XLSXType from 'xlsx';

export interface ColumnConfig {
  declCol: string;
  pnCol: string;
  qtyCol: string;
  headerRow: number; // 1-based row number of header (data starts at headerRow + 1)
}

export interface AggregatedItem {
  key: string;
  decl: string;
  pn: string;
  qty: number;
  rowCount: number;
}

export interface AggregationResult {
  fileName: string;
  sheetName: string;
  items: AggregatedItem[];
  map: Map<string, AggregatedItem>;
  declSet: Set<string>;
  totalDataRows: number;
  uniqueKeyCount: number;
  mergedKeyCount: number;
  totalQty: number;
  skippedEmptyRows: number;
  invalidQtyRows: number;
}

export type CompareStatus = 'match' | 'less' | 'exceed' | 'missing';

export interface ComparisonItem {
  key: string;
  decl: string;
  pn: string;
  reclaimQty: number;
  reclaimRowCount: number;
  importQty: number | null;
  importRowCount: number;
  diff: number | null; // reclaimQty - importQty
  status: CompareStatus;
  note: string;
}

export interface ComparisonSummary {
  total: number;
  match: number;
  less: number;
  exceed: number;
  missing: number;
  issueCount: number; // exceed + missing + less
  errorCount: number; // exceed + missing
  reclaimTotalQty: number;
  matchedImportTotalQty: number;
}

export interface ComparisonResult {
  reclaim: AggregationResult;
  importData: AggregationResult;
  comparisons: ComparisonItem[];
  summary: ComparisonSummary;
}

export const DEFAULT_RECLAIM_COLS: ColumnConfig = {
  declCol: 'A',
  pnCol: 'I',
  qtyCol: 'K',
  headerRow: 1,
};

export const DEFAULT_IMPORT_COLS: ColumnConfig = {
  declCol: 'B',
  pnCol: 'O',
  qtyCol: 'U',
  headerRow: 1,
};

export function colLetterToIndex(col: string): number {
  const cleaned = col.trim().toUpperCase();
  if (!/^[A-Z]+$/.test(cleaned)) {
    throw new Error(`유효하지 않은 열 문자입니다: "${col}"`);
  }
  let idx = 0;
  for (let i = 0; i < cleaned.length; i++) {
    idx = idx * 26 + (cleaned.charCodeAt(i) - 64);
  }
  return idx - 1;
}

export function normalizeDeclKey(val: string): string {
  return val.trim().replace(/-/g, '').toUpperCase();
}

export function normalizePnKey(val: string): string {
  return val.trim().toUpperCase();
}

export function makeCompositeKey(decl: string, pn: string): string {
  return `${normalizeDeclKey(decl)}||${normalizePnKey(pn)}`;
}

function roundQty(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

function parseQty(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  const str = String(raw ?? '').trim().replace(/,/g, '');
  if (!str) return NaN;
  return Number(str);
}

export async function parseAndAggregateExcel(
  buffer: ArrayBuffer | Uint8Array,
  fileName: string,
  config: ColumnConfig
): Promise<AggregationResult> {
  const XLSX = await import('xlsx');
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error(`${fileName}: 시트를 찾을 수 없습니다.`);
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  const declIdx = colLetterToIndex(config.declCol);
  const pnIdx = colLetterToIndex(config.pnCol);
  const qtyIdx = colLetterToIndex(config.qtyCol);
  const startRow = Math.max(0, config.headerRow); // 1-based headerRow -> 0-based first data row

  const map = new Map<string, AggregatedItem>();
  const declSet = new Set<string>();
  let totalDataRows = 0;
  let skippedEmptyRows = 0;
  let invalidQtyRows = 0;
  let totalQty = 0;

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) {
      skippedEmptyRows++;
      continue;
    }

    const decl = String(row[declIdx] ?? '').trim();
    const pn = String(row[pnIdx] ?? '').trim();
    const rawQty = row[qtyIdx];

    if (!decl && !pn) {
      skippedEmptyRows++;
      continue;
    }

    const qty = parseQty(rawQty);
    if (Number.isNaN(qty)) {
      invalidQtyRows++;
      continue;
    }

    totalDataRows++;
    totalQty = roundQty(totalQty + qty);
    declSet.add(normalizeDeclKey(decl));

    const key = makeCompositeKey(decl, pn);
    const existing = map.get(key);
    if (existing) {
      existing.qty = roundQty(existing.qty + qty);
      existing.rowCount += 1;
    } else {
      map.set(key, {
        key,
        decl,
        pn,
        qty: roundQty(qty),
        rowCount: 1,
      });
    }
  }

  const items = Array.from(map.values());
  let mergedKeyCount = 0;
  for (const item of items) {
    if (item.rowCount > 1) mergedKeyCount++;
  }

  return {
    fileName,
    sheetName,
    items,
    map,
    declSet,
    totalDataRows,
    uniqueKeyCount: items.length,
    mergedKeyCount,
    totalQty,
    skippedEmptyRows,
    invalidQtyRows,
  };
}

const STATUS_PRIORITY: Record<CompareStatus, number> = {
  exceed: 0,
  missing: 1,
  less: 2,
  match: 3,
};

export const STATUS_LABELS: Record<CompareStatus, string> = {
  exceed: '초과',
  missing: '미존재',
  less: '미만',
  match: '일치',
};

export function compareAggregations(
  reclaim: AggregationResult,
  importData: AggregationResult
): ComparisonResult {
  const comparisons: ComparisonItem[] = [];
  let match = 0;
  let less = 0;
  let exceed = 0;
  let missing = 0;
  let matchedImportTotalQty = 0;

  for (const rItem of reclaim.items) {
    const iItem = importData.map.get(rItem.key);

    if (!iItem) {
      missing++;
      const declExists = importData.declSet.has(normalizeDeclKey(rItem.decl));
      comparisons.push({
        key: rItem.key,
        decl: rItem.decl,
        pn: rItem.pn,
        reclaimQty: rItem.qty,
        reclaimRowCount: rItem.rowCount,
        importQty: null,
        importRowCount: 0,
        diff: null,
        status: 'missing',
        note: declExists
          ? '신고번호는 존재하나 해당 PN 없음'
          : '수입데이터에 해당 신고번호 없음',
      });
      continue;
    }

    matchedImportTotalQty = roundQty(matchedImportTotalQty + iItem.qty);
    const diff = roundQty(rItem.qty - iItem.qty);

    let status: CompareStatus;
    let note = '';
    if (diff === 0) {
      status = 'match';
      match++;
    } else if (diff < 0) {
      status = 'less';
      less++;
      note = `수입수량보다 ${Math.abs(diff)} 적음 (초과 아님)`;
    } else {
      status = 'exceed';
      exceed++;
      note = `수입수량보다 ${diff} 초과`;
    }

    comparisons.push({
      key: rItem.key,
      decl: rItem.decl,
      pn: rItem.pn,
      reclaimQty: rItem.qty,
      reclaimRowCount: rItem.rowCount,
      importQty: iItem.qty,
      importRowCount: iItem.rowCount,
      diff,
      status,
      note,
    });
  }

  // 이상 항목(초과 → 미존재 → 미만 → 일치) 우선 정렬
  comparisons.sort((a, b) => {
    const pDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (pDiff !== 0) return pDiff;
    const dDiff = a.decl.localeCompare(b.decl);
    if (dDiff !== 0) return dDiff;
    return a.pn.localeCompare(b.pn);
  });

  return {
    reclaim,
    importData,
    comparisons,
    summary: {
      total: comparisons.length,
      match,
      less,
      exceed,
      missing,
      issueCount: exceed + missing + less,
      errorCount: exceed + missing,
      reclaimTotalQty: reclaim.totalQty,
      matchedImportTotalQty,
    },
  };
}

export async function buildComparisonWorkbook(result: ComparisonResult): Promise<XLSXType.WorkBook> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // 1. 비교결과 (전체)
  const compareHeader = [
    '수입신고번호',
    'PN',
    'Reclaim 수량합계',
    'Reclaim 행수',
    '수입데이터 수량합계',
    '수입데이터 행수',
    '차이(Reclaim-수입)',
    '검증결과',
    '비고',
  ];

  const toCompareRow = (c: ComparisonItem) => [
    c.decl,
    c.pn,
    c.reclaimQty,
    c.reclaimRowCount,
    c.importQty ?? '',
    c.importRowCount || '',
    c.diff ?? '',
    STATUS_LABELS[c.status],
    c.note,
  ];

  const wsCompare = XLSX.utils.aoa_to_sheet([
    compareHeader,
    ...result.comparisons.map(toCompareRow),
  ]);
  wsCompare['!cols'] = [
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 20 },
    { wch: 16 },
    { wch: 20 },
    { wch: 12 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsCompare, '비교결과');

  // 2. 확인필요항목 (초과 / 미존재 / 미만)
  const issues = result.comparisons.filter((c) => c.status !== 'match');
  const wsIssues = XLSX.utils.aoa_to_sheet([
    compareHeader,
    ...issues.map(toCompareRow),
  ]);
  wsIssues['!cols'] = wsCompare['!cols'];
  XLSX.utils.book_append_sheet(wb, wsIssues, '확인필요항목');

  // 3. Reclaim_집계 (엑셀 1)
  const aggHeader = ['수입신고번호', 'PN', '수량합계', '원본행수'];
  const aggCols = [{ wch: 20 }, { wch: 18 }, { wch: 14 }, { wch: 12 }];

  const wsReclaim = XLSX.utils.aoa_to_sheet([
    aggHeader,
    ...result.reclaim.items.map((item) => [item.decl, item.pn, item.qty, item.rowCount]),
  ]);
  wsReclaim['!cols'] = aggCols;
  XLSX.utils.book_append_sheet(wb, wsReclaim, 'Reclaim_집계');

  // 4. 수입데이터_집계 (엑셀 2)
  const wsImport = XLSX.utils.aoa_to_sheet([
    aggHeader,
    ...result.importData.items.map((item) => [item.decl, item.pn, item.qty, item.rowCount]),
  ]);
  wsImport['!cols'] = aggCols;
  XLSX.utils.book_append_sheet(wb, wsImport, '수입데이터_집계');

  return wb;
}
