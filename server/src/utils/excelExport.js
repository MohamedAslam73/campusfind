const ExcelJS = require('exceljs');

function formatExcelDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getExportFilename(typeFilter) {
  if (typeFilter === 'Lost') return 'CampusFind_Lost_Reports.xlsx';
  if (typeFilter === 'Found') return 'CampusFind_Found_Reports.xlsx';
  return 'CampusFind_All_Reports.xlsx';
}

/**
 * Generates a formatted Excel (.xlsx) Buffer containing all matching reports.
 */
async function buildReportsWorkbookBuffer(items, typeFilter = 'all') {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CampusFind – Kumaraguru College of Technology';
  workbook.created = new Date();

  const sheetTitle =
    typeFilter === 'Lost'
      ? 'Lost Reports'
      : typeFilter === 'Found'
        ? 'Found Reports'
        : 'All Reports';

  const worksheet = workbook.addWorksheet(sheetTitle, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  worksheet.columns = [
    { header: 'Report ID', key: 'reportId', width: 26 },
    { header: 'Student Name', key: 'studentName', width: 22 },
    { header: 'Contact Number', key: 'phone', width: 18 },
    { header: 'Email ID', key: 'email', width: 28 },
    { header: 'Report Type (Lost/Found)', key: 'type', width: 22 },
    { header: 'Item Name', key: 'itemName', width: 26 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Description', key: 'description', width: 42 },
    { header: 'Location', key: 'location', width: 28 },
    { header: 'Date Lost / Date Found', key: 'incidentDate', width: 22 },
    { header: 'Submission Date', key: 'submissionDate', width: 20 },
    { header: 'Report Status', key: 'status', width: 16 },
  ];

  // Style header row
  const headerRow = worksheet.getRow(1);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B243B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  items.forEach((item) => {
    const row = worksheet.addRow({
      reportId: String(item._id),
      studentName: item.studentName || '—',
      phone: item.phone || '—',
      email: item.email || '—',
      type: item.type || '—',
      itemName: item.itemName || '—',
      category: item.category || '—',
      description: item.description || '—',
      location: item.location || '—',
      incidentDate: formatExcelDate(item.date),
      submissionDate: formatExcelDate(item.createdAt),
      status: item.status || 'Open',
    });

    row.alignment = { vertical: 'top', wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

module.exports = {
  buildReportsWorkbookBuffer,
  getExportFilename,
};
