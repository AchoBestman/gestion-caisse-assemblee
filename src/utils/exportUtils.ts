import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaction } from '../db';

const getTypeLabel = (type: string) => {
  switch (type) {
    case 'increase': return 'Entrée';
    case 'decrease': return 'Sortie';
    case 'dime': return 'Dîme';
    case 'missionnaire': return 'Missionnaire';
    default: return type;
  }
};

export const exportTransactionsToExcel = (data: Transaction[], filename: string = 'Export') => {
  const processedData = data.map(t => ({
    Libellé: t.title_name,
    Date: t.date,
    Type: getTypeLabel(t.type),
    Montant: t.amount,
    Exonéré: t.is_exempt ? 'Oui' : 'Non',
    Pourcentage: t.percentage ? `${t.percentage}%` : '-'
  }));

  const income = data.reduce((sum, t) => sum + (t.type === 'increase' ? t.amount : 0), 0);
  const expenses = data.reduce((sum, t) => sum + (t.type !== 'increase' ? t.amount : 0), 0);
  
  // Add summary rows
  processedData.push({} as any); // Empty row
  processedData.push({ Libellé: 'RÉSUMÉ FINAL', Date: '', Type: '', Montant: 0, Exonéré: '', Pourcentage: '' } as any);
  processedData.push({ Libellé: 'Total Recu', Date: '', Type: '', Montant: income, Exonéré: '', Pourcentage: '' } as any);
  processedData.push({ Libellé: 'Total Depense', Date: '', Type: '', Montant: expenses, Exonéré: '', Pourcentage: '' } as any);
  processedData.push({ Libellé: 'Reste (Solde)', Date: '', Type: '', Montant: income - expenses, Exonéré: '', Pourcentage: '' } as any);

  const ws = XLSX.utils.json_to_sheet(processedData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Données");
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportTransactionsToPDF = (data: Transaction[], title: string = 'Rapport Financier') => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(title, 14, 15);
  
  const tableData = data.map(t => [
    t.title_name + (t.is_exempt ? ' (E)' : ''),
    t.date,
    getTypeLabel(t.type),
    `${t.amount.toLocaleString()} FCFA`
  ]);

  const income = data.reduce((sum, t) => sum + (t.type === 'increase' ? t.amount : 0), 0);
  const expenses = data.reduce((sum, t) => sum + (t.type !== 'increase' ? t.amount : 0), 0);

  autoTable(doc, {
    head: [['Libellé', 'Date', 'Type', 'Montant']],
    body: tableData,
    startY: 25,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] }
  });

  // Calculate position for summary
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setFontSize(12);
  doc.text('RÉSUMÉ DE LA PÉRIODE', 14, finalY);
  doc.setFontSize(10);
  doc.text(`Total Montant Recu: ${income.toLocaleString()} FCFA`, 14, finalY + 8);
  doc.text(`Total Montant Depense: ${expenses.toLocaleString()} FCFA`, 14, finalY + 14);
  doc.setDrawColor(0);
  doc.line(14, finalY + 17, 100, finalY + 17);
  doc.setFont('helvetica', 'bold');
  doc.text(`Reste en Caisse: ${(income - expenses).toLocaleString()} FCFA`, 14, finalY + 23);
  
  doc.save(`${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
};
