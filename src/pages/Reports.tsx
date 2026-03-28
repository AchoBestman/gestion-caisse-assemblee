import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  FileSpreadsheet, 
  Calendar,
  Filter,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Wallet
} from 'lucide-react';
import { fetchTransactions, fetchTitles, Title, Transaction } from '../db';
import { exportTransactionsToExcel, exportTransactionsToPDF } from '../utils/exportUtils';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Reports: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [filterType, setFilterType] = useState('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [titleId, setTitleId] = useState('all');
  const [transactionType, setTransactionType] = useState('all');
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [titles, setTitles] = useState<Title[]>([]);
  const [filteredData, setFilteredData] = useState<Transaction[]>([]);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      const [txs, tts] = await Promise.all([fetchTransactions(user.assembly_id), fetchTitles()]);
      setTransactions(txs);
      setTitles(tts);
    };
    loadData();
  }, [user]);

  useEffect(() => {
    let data = [...transactions];
    
    // Filter out inactive titles by default unless they have transactions?
    // User said "pour ne pas afficher ce libelle dans le rapport"
    data = data.filter(t => t.is_active === 1);

    if (titleId !== 'all') {
      data = data.filter(t => t.title_id === parseInt(titleId));
    }
    
    if (transactionType !== 'all') {
      data = data.filter(t => t.type === transactionType);
    }

    const now = new Date();
    if (filterType === 'month') {
      data = data.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    } else if (filterType === 'year') {
      data = data.filter(t => new Date(t.date).getFullYear() === now.getFullYear());
    } else if (filterType === 'custom') {
      if (startDate) {
        data = data.filter(t => t.date >= startDate);
      }
      if (endDate) {
        data = data.filter(t => t.date <= endDate);
      }
    }
    
    setFilteredData(data);
  }, [transactions, filterType, startDate, endDate, titleId, transactionType]);

  const stats = filteredData.reduce((acc, curr) => {
    if (curr.type === 'increase') acc.income += curr.amount;
    else acc.expenses += curr.amount;
    return acc;
  }, { income: 0, expenses: 0 });

  const balance = stats.income - stats.expenses;

  const exportExcel = () => {
    exportTransactionsToExcel(filteredData, 'Rapport_Financier');
    showToast("Export Excel réussi ! Recherchez le fichier dans vos Téléchargements.", "info");
  };

  const exportPDF = () => {
    exportTransactionsToPDF(filteredData, 'Rapport Financier - Caisse Église');
    showToast("Export PDF réussi ! Recherchez le fichier dans vos Téléchargements.", "info");
  };

  return (
    <div className="reports animate-in">
       <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem' }}>Rapports</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Analysez et exportez vos données financières</p>
      </header>

      <div className="grid grid-cols-3" style={{ marginBottom: '2.5rem' }}>
        <div className="glass card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Entrées Période</span>
            <TrendingUp size={18} color="#4ade80" />
          </div>
          <h2 style={{ fontSize: '1.5rem', color: '#4ade80' }}>+{stats.income.toLocaleString()} FCFA</h2>
        </div>
        <div className="glass card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Dépenses Période</span>
            <TrendingDown size={18} color="#fb7185" />
          </div>
          <h2 style={{ fontSize: '1.5rem', color: '#fb7185' }}>-{stats.expenses.toLocaleString()} FCFA</h2>
        </div>
        <div className="glass card" style={{ border: '1px solid var(--primary-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Solde Période</span>
            <Wallet size={18} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>{balance.toLocaleString()} FCFA</h2>
        </div>
      </div>

       <div className="grid grid-cols-3" style={{ marginBottom: '2.5rem' }}>
        <div className="glass card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} color="var(--primary)" />
            Période
          </h3>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ marginBottom: '1rem' }}>
            <option value="all">Tout le temps</option>
            <option value="month">Ce mois</option>
            <option value="year">Cette année</option>
            <option value="custom">Date personnalisée</option>
          </select>
          
          {filterType === 'custom' && (
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} placeholder="Début" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} placeholder="Fin" />
            </div>
          )}
        </div>

        <div className="glass card">
           <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={20} color="var(--secondary)" />
            Filtres additionnels
          </h3>
          <select value={titleId} onChange={(e) => setTitleId(e.target.value)} style={{ marginBottom: '1rem' }}>
            <option value="all">Tous les titres</option>
            {titles.filter(t => t.is_active === 1).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={transactionType} onChange={(e) => setTransactionType(e.target.value)}>
            <option value="all">Types: Tout</option>
            <option value="increase">Entrées seulement</option>
            <option value="decrease">Sorties Standard</option>
            <option value="dime">Dîmes</option>
            <option value="missionnaire">Missionnaires</option>
          </select>
        </div>

        <div className="glass card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1rem' }}>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={exportExcel}>
            <FileSpreadsheet size={20} /> Exporter en Excel
          </button>
          <button className="btn glass" style={{ width: '100%' }} onClick={exportPDF}>
            <FileText size={20} /> Exporter en PDF
          </button>
        </div>
      </div>

      <div className="glass card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.2rem' }}>Aperçu ({filteredData.length} résultats)</h3>
          <div style={{ fontWeight: 600 }}>
            Total: {filteredData.reduce((acc, curr) => acc + (curr.type === 'increase' ? curr.amount : -curr.amount), 0).toLocaleString()} FCFA
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>LIBELLÉ</th>
              <th>DATE</th>
              <th>TYPE</th>
              <th>MONTANT</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.length === 0 ? (
              <tr style={{ textAlign: 'center' }}>
                <td colSpan={4} style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Aucune donnée correspondante.</td>
              </tr>
            ) : (
              filteredData.map(tx => (
                <tr key={tx.id}>
                  <td style={{ fontWeight: 500 }}>
                    {tx.title_name}
                    {tx.is_exempt === 1 && (
                      <span title="Exonéré" style={{ marginLeft: '0.5rem', color: '#fb7185' }}>
                        <ShieldCheck size={14} style={{ display: 'inline' }} />
                      </span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{tx.date}</td>
                  <td>
                    <span className={`badge badge-${tx.type === 'increase' ? 'increase' : 'decrease'}`}>
                      {tx.type === 'increase' ? 'Entrée' : 
                       tx.type === 'dime' ? 'Dîme' : 
                       tx.type === 'missionnaire' ? 'Missionnaire' : 'Sortie'}
                    </span>
                  </td>
                  <td className={tx.type === 'increase' ? 'increase' : 'decrease'} style={{ textAlign: 'right', fontWeight: 600 }}>
                    {tx.type === 'increase' ? '+' : '-'} {tx.amount.toLocaleString()} FCFA
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Reports;
