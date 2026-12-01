import type * as XLSXType from 'xlsx';

export interface ExportExcelRow {
  'HS 코드': string;
  '원산지': string;
  '포장수량': number;
  '포장단위': string;
  '거래품명(=모델명2)': string;
  '모델명': string;
  '모델명2': string;
  '수량': number | string;
  '단위': string;
  '단가': number;
  '총금액': number | string;
  '순중량': number | string;
}

export const EXPORT_EXCEL_HEADERS = [
  'HS 코드',
  '원산지',
  '포장수량',
  '포장단위',
  '거래품명(=모델명2)',
  '모델명',
  '모델명2',
  '수량',
  '단위',
  '단가',
  '총금액',
  '순중량'
] as const;

export function convertDgfRawDataToExportRows(rawData: any[][]): ExportExcelRow[] {
  const rows: ExportExcelRow[] = [];

  // DGF 열 인덱스 매핑 (0-based)
  // A=0(Item), F=5(Description of Goods), G=6(Product), H=7(Product Short Text),
  // I=8(Net Weight), L=11(Item Quantity), M=12(Unit of Measurement),
  // N=13(Value of Goods), Q=16(Commodity Code / Statistical Suffix), V=21(Ctry/Reg. of Origin)
  for (let r = 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0) continue;

    const itemStr = row[0] != null ? String(row[0]).trim() : '';
    const descF = row[5] != null ? String(row[5]).trim() : '';
    const descH = row[7] != null ? String(row[7]).trim() : '';
    const modelG = row[6] != null ? String(row[6]).trim() : '';
    const hsCodeQ = row[16] != null ? String(row[16]).trim() : '';

    // 요약행(합계행)이나 빈 행 제외: Item 번호가 없고 품명/모델명/HS코드도 없는 행은 스킵
    if (!itemStr && !descF && !descH && !modelG && !hsCodeQ) {
      continue;
    }

    const origin = row[21] != null ? String(row[21]).trim() : '';
    const packQty = 0;
    const packUnit = 'VO';
    const desc = descF || descH;
    const model = modelG;
    const model2 = desc;
    const qtyRaw = row[11];
    const unit = row[12] != null && String(row[12]).trim() !== '' ? String(row[12]).trim() : 'EA';
    const totalAmountRaw = row[13];
    const netWeightRaw = row[8];

    const numQty = parseFloat(String(qtyRaw));
    const numAmount = parseFloat(String(totalAmountRaw));
    const numWeight = parseFloat(String(netWeightRaw));

    const qty = !isNaN(numQty) ? numQty : (qtyRaw ?? 0);
    const totalAmount = !isNaN(numAmount) ? numAmount : (totalAmountRaw ?? 0);
    const netWeight = !isNaN(numWeight) ? numWeight : (netWeightRaw ?? 0);

    const unitPrice =
      !isNaN(numQty) && numQty !== 0 && !isNaN(numAmount)
        ? Number((numAmount / numQty).toFixed(4))
        : 0;

    rows.push({
      'HS 코드': hsCodeQ,
      '원산지': origin,
      '포장수량': packQty,
      '포장단위': packUnit,
      '거래품명(=모델명2)': desc,
      '모델명': model,
      '모델명2': model2,
      '수량': qty,
      '단위': unit,
      '단가': unitPrice,
      '총금액': totalAmount,
      '순중량': netWeight
    });
  }

  return rows;
}

export function convertDgfWorkbookToExportRows(
  workbook: XLSXType.WorkBook,
  xlsxUtils: XLSXType.XLSX$Utils
): ExportExcelRow[] {
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return [];
  }
  const worksheet = workbook.Sheets[firstSheetName];
  if (!worksheet) {
    return [];
  }

  const rawData = xlsxUtils.sheet_to_json<any[]>(worksheet, { header: 1 });
  return convertDgfRawDataToExportRows(rawData);
}

function toNum(v: unknown): number {
  if (v == null) return NaN;
  return parseFloat(String(v).replace(/,/g, ''));
}

/**
 * 무상 수출 엑셀 변환 (0-based 열 인덱스)
 * B=1(모델명), C=2(거래품명), H=7(HS 코드), I=8(원산지), K=10(수량),
 * L=11(단위), N=13(단위 중량), R=17(단가)
 * 총금액 = R × K, 순중량 = N × K
 */
export function convertFreeRawDataToExportRows(rawData: any[][]): ExportExcelRow[] {
  const rows: ExportExcelRow[] = [];
  const str = (v: unknown) => (v != null ? String(v).trim() : '');

  for (let r = 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0) continue;

    const model = str(row[1]);
    const desc = str(row[2]);
    const hsCode = str(row[7]);
    if (!model && !desc && !hsCode) continue;

    const qty = toNum(row[10]);
    const unitPrice = toNum(row[17]);
    const unitWeight = toNum(row[13]);

    rows.push({
      'HS 코드': hsCode,
      '원산지': str(row[8]),
      '포장수량': 0,
      '포장단위': 'VO',
      '거래품명(=모델명2)': desc,
      '모델명': model,
      '모델명2': desc,
      '수량': !isNaN(qty) ? qty : str(row[10]),
      '단위': str(row[11]) || 'EA',
      '단가': !isNaN(unitPrice) ? unitPrice : 0,
      '총금액': !isNaN(unitPrice) && !isNaN(qty) ? Number((unitPrice * qty).toFixed(4)) : 0,
      '순중량': !isNaN(unitWeight) && !isNaN(qty) ? Number((unitWeight * qty).toFixed(4)) : 0
    });
  }

  return rows;
}

export function convertFreeWorkbookToExportRows(
  workbook: XLSXType.WorkBook,
  xlsxUtils: XLSXType.XLSX$Utils
): ExportExcelRow[] {
  const name = workbook.SheetNames[0];
  const ws = name ? workbook.Sheets[name] : undefined;
  if (!ws) return [];
  return convertFreeRawDataToExportRows(xlsxUtils.sheet_to_json<any[]>(ws, { header: 1 }));
}
