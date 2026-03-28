import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Plus,
  ArrowRight,
  Download
} from 'lucide-react';
import { save } from '@tauri-apps/plugin-dialog';
import { copyFile } from '@tauri-apps/plugin-fs';
import { appDataDir, join } from '@tauri-apps/plugin-path';
import { getStats, fetchTransactions } from '../db';
import { useAuth } from '../context/AuthContext';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState({
    balance: 0,
    income: 0,
    expenses: 0,
    incomeGrowth: 0,
    expensesGrowth: 0,
    balanceGrowth: 0,
    periodLabel: ''
  });

  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        const s = await getStats(user.assembly_id);
        setStats(s);
        const txs = await fetchTransactions(user.assembly_id);
        setRecentTransactions(txs.slice(0, 5));
      } catch (e) {
        console.error("Failed to load dashboard data", e);
      }
    };
    loadData();
  }, [user]);

  const handleExportDB = async () => {
    try {
      const dataDir = await appDataDir();
      const dbPath = await join(dataDir, 'church.db');
      
      const filePath = await save({
        filters: [{
          name: 'SQLite Database',
          extensions: ['db']
        }],
        defaultPath: 'church_backup.db'
      });

      if (filePath) {
        await copyFile(dbPath, filePath);
        alert("Base de données exportée avec succès !");
      }
    } catch (e) {
      console.error("Export failed", e);
      alert("Échec de l'exportation : " + e);
    }
  };

  const growthLabel = stats.periodLabel === "Mois en cours" ? "mois dernier" : "exercice précédent";

  return (
    <div className="dashboard animate-in">
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Tableau de bord</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {stats.periodLabel} — {user?.role === 'root' ? 'Toutes les assemblées' : user?.assembly_name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {user?.role === 'root' && (
            <button className="btn" style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-primary)' }} onClick={handleExportDB}>
              <Download size={20} />
              Exporter BD
            </button>
          )}
          <button className="btn btn-primary" onClick={() => navigate('/transactions', { state: { openForm: true } })}>
            <Plus size={20} />
            Nouvelle Transaction
          </button>
        </div>
      </header>

      <div className="grid grid-cols-3" style={{ marginBottom: '2.5rem' }}>
        <div className="glass card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Solde Total (Global)</span>
            <Wallet color="var(--primary)" size={18} />
          </div>
          <h2 style={{ fontSize: '1.8rem' }}>{stats.balance.toLocaleString()} FCFA</h2>
          <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.balanceGrowth >= 0 ? '#4ade80' : '#fb7185' }}>
            {stats.balanceGrowth >= 0 ? '+' : ''}{stats.balanceGrowth}% vs {growthLabel}
          </div>
        </div>

        <div className="glass card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Entrées ({stats.periodLabel === "Mois en cours" ? "Mois" : "Exercice"})</span>
            <TrendingUp color="#4ade80" size={18} />
          </div>
          <h2 style={{ fontSize: '1.8rem' }}>{stats.income.toLocaleString()} FCFA</h2>
          <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.incomeGrowth >= 0 ? '#4ade80' : '#fb7185' }}>
            {stats.incomeGrowth >= 0 ? '+' : ''}{stats.incomeGrowth}% vs {growthLabel}
          </div>
        </div>

        <div className="glass card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Dépenses ({stats.periodLabel === "Mois en cours" ? "Mois" : "Exercice"})</span>
            <TrendingDown color="#fb7185" size={18} />
          </div>
          <h2 style={{ fontSize: '1.8rem' }}>{stats.expenses.toLocaleString()} FCFA</h2>
          <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.expensesGrowth <= 0 ? '#4ade80' : '#fb7185' }}>
            {stats.expensesGrowth >= 0 ? '+' : ''}{stats.expensesGrowth}% vs {growthLabel}
          </div>
        </div>
      </div>

      <div className="glass card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.2rem' }}>Transactions Récentes</h3>
          <button 
            className="btn" 
            style={{ 
              padding: '0.5rem', 
              fontSize: '0.9rem', 
              color: 'var(--pkp-indigo)' 
            }} 
            onClick={() => navigate('/transactions')}
          >
            Voir tout <ArrowRight size={16} />
          </button>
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
            {recentTransactions.map(tx => (
              <tr key={tx.id}>
                <td style={{ fontWeight: 500 }}>{tx.title_name}</td>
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;
