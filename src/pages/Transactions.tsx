import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  FileSpreadsheet, 
  Percent, 
  ShieldCheck, 
  Search, 
  Plus, 
  X, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Save,
  ArrowLeft,
  Calendar,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Wallet,
  CalendarDays
} from 'lucide-react';
import { 
  fetchTransactionsByExercise, 
  fetchTitles, 
  deleteTransaction, 
  addBatchTransactions,
  fetchExercises,
  addExercise,
  deleteExercise,
  getExerciseStats,
  addTitleSimple,
  updateTransaction,
  Title, 
  Transaction,
  Exercise
} from '../db';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { exportTransactionsToExcel, exportTransactionsToPDF } from '../utils/exportUtils';

interface BulkEntryItem {
  id?: number; // Existing transaction ID
  title_id?: number;
  title_name: string;
  amount: string;
  percentage: string;
  type: string;
  is_exempt: boolean;
  isNew?: boolean;
}

const Transactions: React.FC = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  
  // Navigation state
  const [view, setView] = useState<'list' | 'detail'>('list');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  
  // Data state
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [titles, setTitles] = useState<Title[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState<{type: 'exercise' | 'transaction', id: number} | null>(null);

  // Form states
  const [newExercise, setNewExercise] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    libelle: ''
  });
  const [bulkItems, setBulkItems] = useState<BulkEntryItem[]>([]);

  const monthNames = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
  ];

  useEffect(() => {
    if (user) {
      loadExercises();
    }
  }, [user]);

  useEffect(() => {
    if (view === 'detail' && selectedExercise && user) {
      loadExerciseData();
    }
  }, [view, selectedExercise]);

  const loadExercises = async () => {
    setLoading(true);
    try {
      const data = await fetchExercises(user!.assembly_id);
      setExercises(data);
    } catch (err) {
      showToast("Erreur lors du chargement des exercices", "error");
    } finally {
      setLoading(false);
    }
  };

  const loadExerciseData = async () => {
    setLoading(true);
    try {
      const [txs, tts, s] = await Promise.all([
        fetchTransactionsByExercise(selectedExercise!.id, user!.assembly_id),
        fetchTitles(),
        getExerciseStats(selectedExercise!.id, user!.assembly_id)
      ]);
      setTransactions(txs);
      setTitles(tts);
      setStats(s);
    } catch (err) {
      showToast("Erreur lors du chargement des données", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateExercise = () => {
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear();
    setNewExercise({
      month,
      year,
      libelle: `Exercice comptable de ${monthNames[month - 1]} ${year}`
    });
    setShowExerciseModal(true);
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addExercise({
        ...newExercise,
        assembly_id: user!.assembly_id
      });
      showToast("Exercice créé avec succès");
      setShowExerciseModal(false);
      loadExercises();
    } catch (err) {
      showToast("Erreur lors de la création de l'exercice", "error");
    }
  };

  const handleSelectExercise = (ex: Exercise) => {
    setSelectedExercise(ex);
    setView('detail');
    setShowBulkForm(false);
  };

  const handleOpenBulk = () => {
    const activeTitles = titles.filter(t => t.is_active !== 0);
    const existingMap = new Map();
    transactions.forEach(tx => {
      existingMap.set(tx.title_id, tx);
    });

    const initialItems: BulkEntryItem[] = [];

    // Add all active titles (filled if transaction exists, empty if not)
    activeTitles.forEach(t => {
      const existing = existingMap.get(t.id);
      initialItems.push({
        id: existing?.id,
        title_id: t.id,
        title_name: t.name,
        amount: existing ? (existing.percentage ? '' : existing.amount.toString()) : '',
        percentage: existing?.percentage?.toString() || '10',
        type: existing?.type || (t.name.toLowerCase().includes('dime') ? 'dime' : 
                                  t.name.toLowerCase().includes('mission') ? 'missionnaire' : 'increase'),
        is_exempt: existing?.is_exempt === 1
      });
    });

    // Add any inactive titles that have transactions in this exercise (so we can still edit them)
    transactions.forEach(tx => {
      const isAlreadyAdded = initialItems.some(item => item.title_id === tx.title_id);
      if (!isAlreadyAdded) {
        initialItems.push({
          id: tx.id,
          title_id: tx.title_id,
          title_name: tx.title_name || 'Titre inconnu',
          amount: tx.percentage ? '' : tx.amount.toString(),
          percentage: tx.percentage?.toString() || '10',
          type: tx.type,
          is_exempt: tx.is_exempt === 1
        });
      }
    });

    setBulkItems(initialItems);
    setShowBulkForm(true);
  };

  const addEmptyBulkItem = () => {
    setBulkItems([...bulkItems, {
      title_name: '',
      amount: '',
      percentage: '10',
      type: 'increase',
      is_exempt: false,
      isNew: true
    }]);
  };

  const updateBulkItem = (index: number, field: string, value: any) => {
    const newItems = [...bulkItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setBulkItems(newItems);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const itemsToProcess = bulkItems.filter(item => 
      (item.title_name.trim() !== '' && parseFloat(item.amount) > 0) || 
      (item.title_name.trim() !== '' && (item.type === 'dime' || item.type === 'missionnaire')) ||
      item.id // Always process if it already exists (might be zeroing it out)
    );
    
    if (itemsToProcess.length === 0) {
      showToast("Veuillez remplir au moins un montant", "info");
      return;
    }

    try {
      const toCreate = [];
      const toUpdate = [];

      for (const item of itemsToProcess) {
        let titleId = item.title_id;
        if (item.isNew && item.title_name.trim()) {
          titleId = await addTitleSimple(item.title_name.trim());
        }

        if (titleId) {
          const isDynamic = item.type === 'dime' || item.type === 'missionnaire';
          const data: any = {
            title_id: titleId,
            date: new Date(selectedExercise!.year, selectedExercise!.month - 1, 1).toISOString().split('T')[0],
            type: item.type,
            amount: isDynamic ? 0 : parseFloat(item.amount) || 0,
            is_exempt: item.is_exempt ? 1 : 0,
            percentage: isDynamic ? parseFloat(item.percentage) || 0 : null,
            exercise_id: selectedExercise!.id
          };

          if (item.id) {
            toUpdate.push({ id: item.id, data });
          } else if (parseFloat(item.amount) > 0 || isDynamic) {
            toCreate.push(data);
          }
        }
      }

      // Perform updates
      for (const update of toUpdate) {
        // Only update if it's not a newly created title (though shouldn't happen here)
        await updateTransaction(update.id, update.data);
      }

      // Perform creations
      if (toCreate.length > 0) {
        await addBatchTransactions(toCreate, user!.assembly_id, selectedExercise!.id);
      }

      showToast(`Mise à jour effectuée !`);
      setShowBulkForm(false);
      loadExerciseData();
    } catch (err) {
      showToast("Erreur lors de l'enregistrement", "error");
    }
  };

  const handleDeleteTransaction = async (id: number) => {
    try {
      await deleteTransaction(id);
      showToast("Transaction supprimée");
      loadExerciseData();
    } catch (err) {
      showToast("Erreur lors de la suppression", "error");
    }
  };

  const handleDeleteExercise = async (id: number) => {
    try {
      await deleteExercise(id);
      showToast("Exercice supprimé");
      loadExercises();
    } catch (err: any) {
      showToast(err.message || "Erreur lors de la suppression", "error");
    }
  };

  const filteredExercises = exercises.filter(ex => 
    ex.libelle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTransactions = transactions.filter(tx => 
    (tx.title_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (view === 'list') {
    return (
      <div className="exercises-page animate-in">
        <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem' }}>Exercices Comptables</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Sélectionnez un exercice pour gérer les transactions</p>
          </div>
          <button className="btn btn-primary" onClick={handleOpenCreateExercise}>
            <Plus size={20} />
            Exercice comptable
          </button>
        </header>

        <div className="glass card">
          <div style={{ position: 'relative', marginBottom: '1.5rem', maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
            <input 
              type="text" 
              placeholder="Rechercher un exercice..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '3rem' }}
            />
          </div>

          <div className="exercises-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {loading ? (
              <p style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Chargement...</p>
            ) : filteredExercises.length === 0 ? (
              <p style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Aucun exercice trouvé.</p>
            ) : filteredExercises.map(ex => (
              <div key={ex.id} className="glass card exercise-card" style={{ cursor: 'pointer', transition: 'all 0.3s ease', position: 'relative' }} onClick={() => handleSelectExercise(ex)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', background: 'var(--primary)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    <CalendarDays size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem' }}>{ex.libelle}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{monthNames[ex.month - 1]} {ex.year}</p>
                  </div>
                  <ChevronRight size={20} style={{ marginLeft: 'auto', opacity: 0.3 }} />
                </div>
                <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
                  <button className="btn-icon" style={{ color: '#fb7185', padding: '0.5rem' }} onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Supprimer cet exercice et ses réglages ?")) handleDeleteExercise(ex.id);
                  }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {showExerciseModal && (
          <div className="modal-overlay">
            <div className="glass card modal-content" style={{ width: '450px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h3>Nouvel Exercice Comptable</h3>
                <button className="btn-icon" onClick={() => setShowExerciseModal(false)}><X size={20}/></button>
              </div>
              <form onSubmit={handleCreateExercise}>
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem', display: 'block' }}>Mois</label>
                      <select value={newExercise.month} onChange={(e) => {
                        const m = parseInt(e.target.value);
                        setNewExercise({ ...newExercise, month: m, libelle: `Exercice comptable de ${monthNames[m - 1]} ${newExercise.year}` });
                      }}>
                        {monthNames.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem', display: 'block' }}>Année</label>
                      <input type="number" value={newExercise.year} onChange={(e) => {
                        const y = parseInt(e.target.value);
                        setNewExercise({ ...newExercise, year: y, libelle: `Exercice comptable de ${monthNames[newExercise.month - 1]} ${y}` });
                      }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem', display: 'block' }}>Libellé de l'exercice</label>
                    <input type="text" value={newExercise.libelle} onChange={(e) => setNewExercise({ ...newExercise, libelle: e.target.value })} required />
                  </div>
                </div>
                <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem' }}>
                  <button type="button" className="btn glass" style={{ flex: 1 }} onClick={() => setShowExerciseModal(false)}>Annuler</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Créer</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Detail View
  return (
    <div className="exercise-detail animate-in">
      <header style={{ marginBottom: '2rem' }}>
        <button className="btn glass" style={{ marginBottom: '1rem', padding: '0.5rem 1rem' }} onClick={() => setView('list')}>
          <ArrowLeft size={18} /> Retour aux exercices
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem' }}>{selectedExercise?.libelle}</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Gestion des transactions pour la période</p>
          </div>
          <button className="btn btn-primary" onClick={showBulkForm ? () => setShowBulkForm(false) : handleOpenBulk}>
            {showBulkForm ? <><X size={18} /> Fermer la saisie</> : (
              transactions.length > 0 ? <><Save size={18} /> Modifier l'exercice</> : <><Plus size={18} /> Saisie Groupée</>
            )}
          </button>
        </div>
      </header>

      {showBulkForm && (
        <div className="glass card animate-in" style={{ marginBottom: '2rem', border: '1px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Save size={20} color="var(--primary)" />
              {transactions.length > 0 ? "Modifier l'exercice" : "Saisie Groupée"} - {selectedExercise?.libelle}
            </h3>
            <button className="btn glass" onClick={addEmptyBulkItem} style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
              <Plus size={16} /> Nouveau Titre (Hors liste)
            </button>
          </div>

          <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '0.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 150px 200px 100px 80px', gap: '1rem', padding: '0 1rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              <div>TITRE / LIBELLÉ</div>
              <div>TYPE</div>
              <div>MONTANT / %</div>
              <div>EXONÉRÉ</div>
              <div></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {bulkItems.map((item, index) => (
                <div key={index} className="glass" style={{ display: 'grid', gridTemplateColumns: '1fr 150px 200px 100px 80px', gap: '1rem', alignItems: 'center', padding: '0.6rem 1rem', borderRadius: '12px' }}>
                  <div>
                    {item.isNew ? (
                      <input type="text" placeholder="Entrez le nouveau titre..." value={item.title_name} onChange={(e) => updateBulkItem(index, 'title_name', e.target.value)} autoFocus />
                    ) : (
                      <span style={{ fontWeight: 600 }}>{item.title_name}</span>
                    )}
                  </div>
                  <div>
                    <select value={item.type} onChange={(e) => updateBulkItem(index, 'type', e.target.value)} style={{ padding: '0.3rem', fontSize: '0.85rem' }}>
                      <option value="increase">Entrée</option>
                      <option value="decrease">Sortie</option>
                      <option value="dime">Dîme</option>
                      <option value="missionnaire">Missionnaire</option>
                    </select>
                  </div>
                  <div>
                    {item.type === 'dime' || item.type === 'missionnaire' ? (
                      <div style={{ position: 'relative' }}>
                        <input type="number" placeholder="%" value={item.percentage} onChange={(e) => updateBulkItem(index, 'percentage', e.target.value)} style={{ paddingRight: '1.5rem' }} />
                        <Percent size={14} style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
                      </div>
                    ) : (
                      <input type="number" placeholder="0.00" value={item.amount} onChange={(e) => updateBulkItem(index, 'amount', e.target.value)} />
                    )}
                  </div>
                  <div>
                    {item.type === 'increase' && (
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', justifyContent: 'center' }}>
                        <input type="checkbox" checked={item.is_exempt} onChange={(e) => updateBulkItem(index, 'is_exempt', e.target.checked)} />
                        <ShieldCheck size={16} color={item.is_exempt ? '#fb7185' : 'var(--text-secondary)'} />
                      </label>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <button className="btn-icon" style={{ color: '#fb7185' }} onClick={() => setBulkItems(bulkItems.filter((_, i) => i !== index))}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleBulkSubmit} style={{ minWidth: '200px' }}>
              {transactions.length > 0 ? "Mettre à jour l'exercice" : "Enregistrer l'exercice"}
            </button>
          </div>
        </div>
      )}

      {/* Transactions List */}
      <div className="glass card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input type="text" placeholder="Rechercher dans cet exercice..." style={{ paddingLeft: '2.5rem' }} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="glass btn-icon" title="Exporter Excel" onClick={() => exportTransactionsToExcel(transactions, `Exercice_${selectedExercise?.libelle}`)}>
              <FileSpreadsheet size={24} color="var(--primary)" />
            </button>
            <button className="glass btn-icon" title="Exporter PDF" onClick={() => exportTransactionsToPDF(transactions, `Rapport_${selectedExercise?.libelle}`)}>
              <FileText size={24} color="var(--primary)" />
            </button>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>LIBELLÉ</th>
              <th>TYPE</th>
              <th>MONTANT</th>
              <th style={{ textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>Chargement...</td></tr>
            ) : filteredTransactions.length === 0 ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>Aucune transaction enregistrée.</td></tr>
            ) : filteredTransactions.map(tx => (
              <tr key={tx.id}>
                <td style={{ fontWeight: 500 }}>
                  {tx.title_name}
                  {tx.is_exempt === 1 && <ShieldCheck size={14} style={{ marginLeft: '0.5rem', color: '#fb7185', display: 'inline' }} />}
                </td>
                <td>
                  <span className={`badge badge-${tx.type === 'increase' ? 'increase' : 'decrease'}`}>
                    {tx.type === 'increase' ? 'Entrée' : tx.type === 'dime' ? 'Dîme' : tx.type === 'missionnaire' ? 'Missionnaire' : 'Sortie'}
                  </span>
                </td>
                <td className={tx.type === 'increase' ? 'increase' : 'decrease'} style={{ fontWeight: 600 }}>
                  {tx.type === 'increase' ? '+' : '-'} {tx.amount.toLocaleString()} FCFA
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn-icon" style={{ color: '#fb7185' }} onClick={() => {
                    if (confirm("Supprimer cette transaction ?")) handleDeleteTransaction(tx.id);
                  }}>
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bilan Global Section */}
      {stats && (
        <div className="bilan-global animate-in" style={{ marginTop: '3rem' }}>
          <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
             <Wallet size={28} color="var(--primary)" /> Bilan Global de l'Exercice
          </h2>
          <div className="grid grid-cols-3">
            <div className="glass card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Entrées (Mois)</span>
                <TrendingUp color="#4ade80" size={18} />
              </div>
              <h2 style={{ fontSize: '1.8rem', color: '#4ade80' }}>+{stats.income.toLocaleString()} FCFA</h2>
              <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.incomeGrowth >= 0 ? '#4ade80' : '#fb7185' }}>
                {stats.incomeGrowth >= 0 ? '+' : ''}{stats.incomeGrowth}% vs mois dernier
              </div>
            </div>

            <div className="glass card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Dépenses (Mois)</span>
                <TrendingDown color="#fb7185" size={18} />
              </div>
              <h2 style={{ fontSize: '1.8rem', color: '#fb7185' }}>-{stats.expenses.toLocaleString()} FCFA</h2>
              <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.expensesGrowth <= 0 ? '#4ade80' : '#fb7185' }}>
                {stats.expensesGrowth >= 0 ? '+' : ''}{stats.expensesGrowth}% vs mois dernier
              </div>
            </div>

            <div className="glass card" style={{ border: '2px solid var(--primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 700 }}>Reste (Solde)</span>
                <Wallet color="var(--primary)" size={18} />
              </div>
              <h2 style={{ fontSize: '2rem' }}>{stats.balance.toLocaleString()} FCFA</h2>
              <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: stats.balanceGrowth >= 0 ? '#4ade80' : '#fb7185' }}>
                {stats.balanceGrowth >= 0 ? '+' : ''}{stats.balanceGrowth}% vs mois dernier
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
