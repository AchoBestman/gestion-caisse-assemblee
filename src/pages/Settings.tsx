import React, { useState, useEffect } from 'react';
import { Plus, Tag, Trash2, AlertCircle, Edit2, Check, X, Search, Eye, EyeOff, ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { fetchTitles, addTitle, updateTitle, deleteTitle, updateTitleStatus, Title, updateTitleOrder } from '../db';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const Settings: React.FC = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [titles, setTitles] = useState<Title[]>([]);
  
  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      await updateTitleStatus(id, currentStatus === 1 ? 0 : 1);
      showToast('Statut mis à jour');
      await loadTitles();
    } catch (err: any) {
      showToast(err.message || "Erreur lors de l'ajour", 'error');
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= titles.length) return;
    handleMoveToIndex(index, newIndex);
  };

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleMoveToIndex = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const newTitles = [...titles];
    const item = newTitles.splice(fromIndex, 1)[0];
    newTitles.splice(toIndex, 0, item);
    
    setTitles(newTitles);

    try {
      for (let i = 0; i < newTitles.length; i++) {
        await updateTitleOrder(newTitles[i].id, i + 1);
      }
    } catch (err) {
      showToast("Erreur lors de la réorganisation", "error");
      loadTitles();
    }
  };

  const onDragStart = (e: React.DragEvent, index: number) => {
    if (searchTerm || editingId !== null) return; 
    setDraggedIndex(index);
    e.dataTransfer.setData("text/plain", index.toString());
    e.dataTransfer.effectAllowed = "move";
    
    // Create a custom drag image if needed, or just let it be
    const target = e.currentTarget as HTMLElement;
    target.style.opacity = '0.4';
  };

  const onDragEnter = (index: number) => {
    if (draggedIndex === null || draggedIndex === index) return;
    
    // Live swap
    const newTitles = [...titles];
    const item = newTitles.splice(draggedIndex, 1)[0];
    newTitles.splice(index, 0, item);
    
    setTitles(newTitles);
    setDraggedIndex(index);
  };

  const onDragEnd = async (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.style.opacity = '1';
    
    if (draggedIndex === null) return;
    setDraggedIndex(null);

    try {
      for (let i = 0; i < titles.length; i++) {
        await updateTitleOrder(titles[i].id, i + 1);
      }
    } catch (err) {
      showToast("Erreur lors de la sauvegarde de l'ordre", "error");
      loadTitles();
    }
  };

  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadTitles = async () => {
    try {
      const data = await fetchTitles();
      setTitles(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTitles();
  }, []);

  const handleAddTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleName = newTitle.trim();
    if (!titleName) return;

    if (titles.some(t => t.name.toLowerCase() === titleName.toLowerCase())) {
      setError("Ce titre existe déjà.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await addTitle(titleName);
      setNewTitle('');
      showToast('Titre ajouté avec succès !');
      await loadTitles();
    } catch (err: any) {
      showToast(err.message || "Erreur lors de l'ajout", 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (title: Title) => {
    setEditingId(title.id);
    setEditValue(title.name);
  };

  const handleUpdateTitle = async (id: number) => {
    if (!editValue.trim()) return;
    setLoading(true);
    try {
      await updateTitle(id, editValue.trim());
      setEditingId(null);
      showToast('Titre mis à jour avec succès !');
      await loadTitles();
    } catch (err: any) {
      showToast(err.message || "Erreur lors de la mise à jour", 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTitle = async (id: number) => {
    setDeleteId(id);
    setShowConfirm(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setLoading(true);
    setError(null);
    try {
      await deleteTitle(deleteId);
      showToast('Titre supprimé avec succès !');
      await loadTitles();
      setShowConfirm(false);
    } catch (err: any) {
      showToast(err.message || "Erreur lors de la suppression", 'error');
    } finally {
      setLoading(false);
      setDeleteId(null);
    }
  };

  return (
    <div className="settings animate-in">
       <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem' }}>Paramètres</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Configurez les options de votre application</p>
      </header>

      {error && (
        <div className="glass" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fb7185', padding: '1rem', marginBottom: '1.5rem', borderRadius: '12px', border: '1px solid rgba(251, 113, 133, 0.2)' }}>
          <AlertCircle size={20} />
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2">
        <div className="glass card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Tag size={20} color="var(--primary)" />
            Gestion des Titres (Libellés)
          </h3>
          
          <form onSubmit={handleAddTitle} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
            <input 
              type="text" 
              placeholder="Nouveau titre..." 
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !newTitle.trim()}>
              <Plus size={20} /> Ajouter
            </button>
          </form>

          <div style={{ marginBottom: '1.5rem', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Rechercher un titre..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '3rem' }}
            />
          </div>

          <div className="titles-list" style={{ display: 'grid', gap: '0.8rem' }}>
            {titles
              .filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()))
              .map((title, index) => (
              <div 
                key={title.id} 
                className={`glass ${draggedIndex === index ? 'dragging' : ''}`} 
                style={{ 
                  padding: '0.8rem 1rem', 
                  borderRadius: '12px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  border: '1px solid var(--glass-border)',
                  cursor: searchTerm ? 'default' : 'grab',
                  opacity: draggedIndex === index ? 0.5 : 1,
                  transition: 'transform 0.2s',
                  background: draggedIndex === index ? 'rgba(var(--primary-rgb), 0.1)' : 'var(--glass)'
                }}
                draggable={!searchTerm && editingId === null}
                onDragStart={(e) => onDragStart(e, index)}
                onDragEnter={() => onDragEnter(index)}
                onDragOver={(e) => e.preventDefault()}
                onDragEnd={onDragEnd}
              >
                {editingId === title.id ? (
                  <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                    <input 
                      autoFocus
                      type="text" 
                      value={editValue} 
                      onChange={(e) => setEditValue(e.target.value)} 
                      style={{ padding: '0.4rem 0.8rem' }}
                    />
                    <button className="btn btn-primary" style={{ padding: '0.4rem' }} onClick={() => handleUpdateTitle(title.id)}>
                      <Check size={18} />
                    </button>
                    <button className="btn glass" style={{ padding: '0.4rem' }} onClick={() => setEditingId(null)}>
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {!searchTerm && (
                        <div style={{ color: 'var(--text-secondary)', opacity: 0.4, cursor: 'grab' }}>
                          <GripVertical size={20} />
                        </div>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <button 
                          className="btn-icon" 
                          style={{ padding: 0 }} 
                          disabled={index === 0 || !!searchTerm}
                          onClick={() => handleMove(index, 'up')}
                        >
                          <ArrowUp size={14} style={{ opacity: (index === 0 || !!searchTerm) ? 0.2 : 0.6 }} />
                        </button>
                        <button 
                          className="btn-icon" 
                          style={{ padding: 0 }}
                          disabled={index === titles.length - 1 || !!searchTerm}
                          onClick={() => handleMove(index, 'down')}
                        >
                          <ArrowDown size={14} style={{ opacity: (index === titles.length - 1 || !!searchTerm) ? 0.2 : 0.6 }} />
                        </button>
                      </div>
                      <span style={{ fontWeight: 500, color: title.is_active === 0 ? 'var(--text-secondary)' : 'inherit', textDecoration: title.is_active === 0 ? 'line-through' : 'none' }}>
                        {title.name}
                        {title.is_active === 0 && <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', opacity: 0.6 }}>(Inactif)</span>}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        onClick={() => handleToggleStatus(title.id, title.is_active)}
                        style={{ background: 'none', border: 'none', color: title.is_active === 1 ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer' }}
                        title={title.is_active === 1 ? "Désactiver" : "Activer"}
                      >
                        {title.is_active === 1 ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                      <button 
                        onClick={() => handleStartEdit(title)} 
                        style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                        title="Modifier"
                      >
                        <Edit2 size={18} />
                      </button>
                      {user?.role === 'root' && (
                        <button 
                          onClick={() => handleDeleteTitle(title.id)} 
                          style={{ background: 'none', border: 'none', color: '#fb7185', cursor: 'pointer' }}
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="glass card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} color="var(--secondary)" />
            Informations de l'Assemblée
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6' }}>
            Ces informations sont liées à votre compte et apparaissent sur vos rapports.
          </p>
          <div style={{ marginTop: '1.5rem', display: 'grid', gap: '1rem' }}>
             <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Nom de l'assemblée actuelle</label>
                <input type="text" value={user?.assembly_name || ''} readOnly style={{ opacity: 0.8, cursor: 'not-allowed' }} />
             </div>
             <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.85rem' }}>
                <p><strong>Note:</strong> Seuls les super-administrateurs peuvent modifier les informations structurelles des assemblées.</p>
             </div>
          </div>
        </div>
      </div>

      {showConfirm && (
        <div className="modal-overlay animate-in" style={{ 
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', 
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 
        }}>
          <div className="glass card" style={{ width: '400px', textAlign: 'center', padding: '2rem' }}>
            <div style={{ color: '#fb7185', marginBottom: '1rem' }}>
              <Trash2 size={48} />
            </div>
            <h3 style={{ marginBottom: '1rem' }}>Confirmer la suppression</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              Voulez-vous vraiment supprimer ce titre ? Cette action est irréversible.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button className="btn glass" onClick={() => setShowConfirm(false)} disabled={loading}>
                Annuler
              </button>
              <button className="btn" style={{ background: '#fb7185', color: 'white' }} onClick={confirmDelete} disabled={loading}>
                {loading ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
