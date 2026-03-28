import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  Trash2, 
  Edit2, 
  Search, 
  X,
  AlertCircle
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { 
  fetchAssemblies, 
  addAssembly, 
  updateAssembly, 
  deleteAssembly 
} from '../../db';

const Assemblies: React.FC = () => {
  const { showToast } = useToast();
  const [assemblies, setAssemblies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAssemblies();
      setAssemblies(data);
    } catch (err) {
      showToast("Erreur lors du chargement des assemblées", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (assembly?: any) => {
    if (assembly) {
      setEditingId(assembly.id);
      setFormName(assembly.nom);
    } else {
      setEditingId(null);
      setFormName('');
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setFormLoading(true);
    try {
      if (editingId) {
        await updateAssembly(editingId, formName.trim());
        showToast("Assemblée mise à jour");
      } else {
        await addAssembly(formName.trim());
        showToast("Assemblée ajoutée");
      }
      setShowModal(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || "Une erreur est survenue", "error");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Voulez-vous vraiment supprimer cette assemblée ?")) return;
    try {
      await deleteAssembly(id);
      showToast("Assemblée supprimée");
      loadData();
    } catch (err: any) {
      showToast(err.message || "Erreur lors de la suppression", "error");
    }
  };

  const filteredAssemblies = assemblies.filter(a => 
    a.nom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="assemblies-management animate-in">
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Gestion des Assemblées</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Configurez les différentes assemblées du système</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={20} />
          Nouvelle Assemblée
        </button>
      </header>

      <div className="glass card">
        <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
          <input 
            type="text" 
            placeholder="Rechercher une assemblée..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '3rem' }}
          />
        </div>

        <table>
          <thead>
            <tr>
              <th>NOM DE L'ASSEMBLÉE</th>
              <th>ID</th>
              <th style={{ textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssemblies.map(a => (
              <tr key={a.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <div style={{ width: '32px', height: '32px', background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                      <Building2 size={16} />
                    </div>
                    <span style={{ fontWeight: 600 }}>{a.nom}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>#{a.id}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <button className="btn-icon" onClick={() => handleOpenModal(a)} title="Modifier">
                      <Edit2 size={18} />
                    </button>
                    <button className="btn-icon" style={{ color: '#fb7185' }} onClick={() => handleDelete(a.id)} title="Supprimer">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredAssemblies.length === 0 && !loading && (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <AlertCircle size={48} style={{ margin: '0 auto 1rem', opacity: 0.2 }} />
            <p>Aucune assemblée trouvée.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="glass card modal-content" style={{ width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3>{editingId ? 'Modifier l\'assemblée' : 'Nouvelle Assemblée'}</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}><X size={20}/></button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Nom de l'assemblée</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Assemblée de Cocody" 
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required 
                    autoFocus
                  />
                </div>
              </div>

              <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn glass" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Chargement...' : (editingId ? 'Enregistrer' : 'Créer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assemblies;
