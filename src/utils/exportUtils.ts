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

const groupTransactions = (data: Transaction[]) => {
  const groups = new Map<string, { title: string, type: string, total: number, count: number }>();
  data.forEach(t => {
    const key = `${t.title_id}_${t.type}`;
    if (!groups.has(key)) {
      groups.set(key, { title: t.title_name || 'Inconnu', type: t.type, total: 0, count: 0 });
    }
    const group = groups.get(key)!;
    group.total += t.amount;
    group.count += 1;
  });
  return Array.from(groups.values()).sort((a, b) => a.title.localeCompare(b.title));
};

export const exportTransactionsToExcel = (data: Transaction[], filename: string = 'Export', format: 'standard' | 'detailed' = 'standard') => {
  let processedData: any[] = [];

  if (format === 'standard') {
    const grouped = groupTransactions(data);
    processedData = grouped.map(g => ({
      Libellé: g.title,
      Type: getTypeLabel(g.type),
      Montant: g.total,
      'Nombre de lignes': g.count
    }));
  } else {
    processedData = data.sort((a, b) => (a.title_name || '').localeCompare(b.title_name || '')).map(t => ({
      Libellé: t.title_name,
      Date: t.date,
      Motif: t.description || '-',
      Type: getTypeLabel(t.type),
      Montant: t.amount,
      Exonéré: t.is_exempt ? 'Oui' : 'Non',
      Pourcentage: t.percentage ? `${t.percentage}%` : '-'
    }));
  }

  const income = data.reduce((sum, t) => sum + (t.type === 'increase' ? t.amount : 0), 0);
  const expenses = data.reduce((sum, t) => sum + (t.type !== 'increase' ? t.amount : 0), 0);
  
  // Add summary rows
  processedData.push({});
  processedData.push({ Libellé: 'RÉSUMÉ FINAL', Montant: income - expenses });
  processedData.push({ Libellé: 'Total Recu', Montant: income });
  processedData.push({ Libellé: 'Total Depense', Montant: expenses });

  const ws = XLSX.utils.json_to_sheet(processedData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Données");
  XLSX.writeFile(wb, `${filename}_${format}_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportTransactionsToPDF = (data: Transaction[], title: string = 'Rapport Financier', format: 'standard' | 'detailed' = 'standard') => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(`${title} (${format === 'detailed' ? 'Détaillé' : 'Standard'})`, 14, 15);
  
  let tableHead: string[][] = [];
  let tableBody: any[][] = [];

  if (format === 'standard') {
    const grouped = groupTransactions(data);
    tableHead = [['Libellé', 'Type', 'Montant Total', 'Lignes']];
    tableBody = grouped.map(g => [
      g.title,
      getTypeLabel(g.type),
      `${g.total.toLocaleString()} FCFA`,
      g.count.toString()
    ]);
  } else {
    tableHead = [['Libellé', 'Date', 'Motif / Description', 'Type', 'Montant']];
    tableBody = data.sort((a, b) => (a.title_name || '').localeCompare(b.title_name || '')).map(t => [
      t.title_name,
      new Date(t.date).toLocaleDateString(),
      t.description || '-',
      getTypeLabel(t.type),
      `${t.amount.toLocaleString()} FCFA`
    ]);
  }

  const income = data.reduce((sum, t) => sum + (t.type === 'increase' ? t.amount : 0), 0);
  const expenses = data.reduce((sum, t) => sum + (t.type !== 'increase' ? t.amount : 0), 0);

  autoTable(doc, {
    head: tableHead,
    body: tableBody,
    startY: 25,
    styles: { fontSize: format === 'detailed' ? 8 : 9 },
    headStyles: { fillColor: [79, 70, 229] }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setFontSize(12);
  doc.text('RÉSUMÉ DE LA PÉRIODE', 14, finalY);
  doc.setFontSize(10);
  doc.text(`Total Recu: ${income.toLocaleString()} FCFA`, 14, finalY + 8);
  doc.text(`Total Depense: ${expenses.toLocaleString()} FCFA`, 14, finalY + 14);
  doc.setDrawColor(0);
  doc.line(14, finalY + 17, 100, finalY + 17);
  doc.setFont('helvetica', 'bold');
  doc.text(`Solde Final: ${(income - expenses).toLocaleString()} FCFA`, 14, finalY + 23);
  
  doc.save(`${title.replace(/\s+/g, '_')}_${format}.pdf`);
};
