import ExcelJS from 'exceljs';

export async function exportTransactionsToExcelProtected(transactions: any[], fileName: string) {
  if (!transactions || transactions.length === 0) return;

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('السجل المالي', {
    views: [{ rightToLeft: true }] // Ensure RTL for Arabic
  });

  // Define columns
  worksheet.columns = [
    { header: 'المعرف', key: 'id', width: 25 },
    { header: 'النوع', key: 'type', width: 15 },
    { header: 'المبلغ', key: 'amount', width: 15 },
    { header: 'التصنيف', key: 'category', width: 20 },
    { header: 'البيان', key: 'description', width: 30 },
    { header: 'التاريخ والوقت', key: 'date', width: 25 },
  ];

  // Style header
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
  worksheet.getRow(1).alignment = { horizontal: 'center' };

  transactions.forEach(tx => {
    const row = worksheet.addRow({
      id: tx.id,
      type: tx.type === 'INCOME' ? 'إيراد' : 'مصروف',
      amount: tx.type === 'INCOME' ? `+${tx.amount}` : `-${tx.amount}`,
      category: tx.category,
      description: tx.description,
      date: new Date(tx.createdAt).toLocaleString('ar-EG')
    });
    row.alignment = { horizontal: 'center' };
  });

  // Protect sheet with an impossible-to-guess random password
  // Set all permissions to false to prevent ANY modification or copying
  const randomSec = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  await worksheet.protect(randomSec, {
    objects: true,
    scenarios: true,
    selectLockedCells: false,   // Prevents clicking and copying!
    selectUnlockedCells: false, // Prevents clicking and copying!
    formatCells: false,
    formatColumns: false,
    formatRows: false,
    insertColumns: false,
    insertRows: false,
    insertHyperlinks: false,
    deleteColumns: false,
    deleteRows: false,
    sort: false,
    autoFilter: false,
    pivotTables: false
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');

  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileName}.xlsx`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

