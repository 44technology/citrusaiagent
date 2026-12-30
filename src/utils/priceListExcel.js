import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';

// Column order of the weekly price list template
export const COLUMNS = [
  ['itemCode', 'Item code', 11], ['product', 'Product', 26], ['variety', 'Variety / Type', 18], ['salesUnit', 'Sales unit', 20],
  ['origin', 'Origin', 12], ['size', 'Size / caliber', 15], ['availableQty', 'Available qty & unit', 18],
  ['price', 'Price / sales unit', 14], ['deliveryTerms', 'Delivery terms', 34], ['grade', 'Grade', 11], ['packingNotes', 'Packing notes', 24],
];

const norm = (v) => String(v ?? '').trim().toLowerCase();

export async function readPriceList(file) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
  const head = rows.findIndex(r => r.some(c => norm(c) === 'product') && r.some(c => norm(c).startsWith('price')));
  if (head < 0) throw new Error('Could not find the header row (Product / Price) in the first sheet.');
  const at = COLUMNS.map(([key, label]) => [key, rows[head].findIndex(c => norm(c) === norm(label))]);
  const items = rows.slice(head + 1)
    .map(r => Object.fromEntries(at.map(([key, i]) => [key, i >= 0 ? String(r[i] ?? '').trim() : ''])))
    .filter(it => it.product || it.itemCode);
  const title = rows.slice(0, head).flat().map(String).find(c => c.includes('Price List')) || '';
  return { items, title };
}

export async function downloadPriceList({ marketLabel, weekStart, currency, terms, items }) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Weekly Price List', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = COLUMNS.map(([, , width]) => ({ width }));
  ws.mergeCells('C1:H1');
  ws.getCell('C1').value = `Weekly Produce Price List | ${marketLabel}`;
  ws.getCell('C1').font = { bold: true, size: 16, color: { argb: 'FF2E7D32' } };
  ws.getCell('C1').alignment = { horizontal: 'center' };
  ws.getRow(2).values = ['Week of', weekStart, 'Currency', currency, 'Terms / location', terms || ''];
  ws.getRow(2).font = { bold: true };
  ws.getCell('A3').value = 'Blank prices are pending quotation.';
  ws.getCell('A3').font = { italic: true, color: { argb: 'FF666666' } };
  const headerRow = ws.getRow(4);
  headerRow.values = COLUMNS.map(([, label]) => label);
  headerRow.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E7D32' } };
    c.alignment = { wrapText: true, vertical: 'middle' };
  });
  items.forEach(it => {
    const row = ws.addRow(COLUMNS.map(([key]) => (key === 'price' ? (it.price === '' || it.price == null ? null : Number(it.price)) : it[key] || '')));
    row.getCell(8).numFmt = '#,##0.00';
    row.eachCell({ includeEmpty: true }, c => { c.border = { bottom: { style: 'hair', color: { argb: 'FFCCCCCC' } } }; });
  });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Sweet_Fresh_${marketLabel}_Price_List_${weekStart}.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
}
