import React, { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Trash2, 
  User as UserIcon,
  Search,
  X,
  Edit2
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchAssemblies, 
  fetchUsers, 
  fetchRoles, 
  addUser, 
  deleteUser, 
  updateUserRole, 
  updateUserAssembly,
  updateUser
} from '../../db';

const Users: React.FC = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [assemblies, setAssemblies] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // New User Form
  const [newUser, setNewUser] = useState({
    email: '',
    full_name: '',
    password: '',
    role_id: 0,
    assembly_id: 0
  });

  const [editingUser, setEditingUser] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: '',
    password: '',
    role_id: 0,
    assembly_id: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [assRes, rolesRes, usersRes] = await Promise.all([
        fetchAssemblies(),
        fetchRoles(),
        fetchUsers()
      ]);
      setAssemblies(assRes);
      setRoles(rolesRes);
      setUsers(usersRes);

      // Set defaults for new user form
      const defaultRole = rolesRes.find((r: any) => r.slug === 'user')?.id || rolesRes[0]?.id || 0;
      const defaultAssembly = assRes[0]?.id || 0;
      
      setNewUser(prev => ({
        ...prev,
        role_id: prev.role_id || defaultRole,
        assembly_id: prev.assembly_id || defaultAssembly
      }));

    } catch (err) {
      showToast("Erreur lors du chargement des données", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.assembly_id) {
      showToast("Veuillez sélectionner une assemblée", "error");
      return;
    }
    if (!newUser.role_id) {
      showToast("Veuillez sélectionner un rôle", "error");
      return;
    }
    try {
      await addUser(newUser);
      showToast("Utilisateur créé avec succès");
      setShowAddModal(false);
      setNewUser({ 
        email: '', 
        full_name: '', 
        password: '', 
        role_id: roles.find((r: any) => r.slug === 'user')?.id || roles[0]?.id || 0, 
        assembly_id: assemblies[0]?.id || 0 
      });
      loadData();
    } catch (err) {
      showToast("Erreur lors de la création", "error");
    }
  };
  
  const handleOpenEdit = (u: any) => {
    setEditingUser(u);
    setEditForm({
      full_name: u.full_name,
      password: '', // Don't show password
      role_id: u.role_id,
      assembly_id: u.assembly_id
    });
    setShowEditModal(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      // Update name and/or password
      await updateUser(editingUser.id, {
        full_name: editForm.full_name,
        password: editForm.password || undefined
      });
      
      // Update role if changed
      if (editForm.role_id !== editingUser.role_id) {
        await updateUserRole(editingUser.id, editForm.role_id);
      }
      
      // Update assembly if changed
      if (editForm.assembly_id !== editingUser.assembly_id) {
        await updateUserAssembly(editingUser.id, editForm.assembly_id);
      }
      
      showToast("Utilisateur mis à jour avec succès");
      setShowEditModal(false);
      loadData();
    } catch (err) {
      showToast("Erreur lors de la mise à jour", "error");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!confirm("Supprimer cet utilisateur ?")) return;
    try {
      await deleteUser(id);
      showToast("Utilisateur supprimé");
      loadData();
    } catch (err) {
      showToast("Erreur de suppression", "error");
    }
  };

  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="users-management animate-in">
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Utilisateurs & Rôles</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Gérez les accès et les permissions du système</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <UserPlus size={20} />
          Nouvel Utilisateur
        </button>
      </header>

      <div className="glass card" style={{ marginBottom: '2rem' }}>
        <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
          <input 
            type="text" 
            placeholder="Rechercher un utilisateur par nom ou email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '3rem' }}
          />
        </div>

        <table>
          <thead>
            <tr>
              <th>UTILISATEUR</th>
              <th>RÔLE</th>
              <th>ASSEMBLÉE</th>
              <th style={{ textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <div style={{ width: '32px', height: '32px', background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                      <UserIcon size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <select 
                    value={u.role_id} 
                    onChange={(e) => {
                      updateUserRole(u.id, parseInt(e.target.value)).then(() => loadData());
                    }}
                    style={{ background: 'transparent', border: 'none', padding: 0, textTransform: 'capitalize' }}
                  >
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </td>
                <td>
                  <select 
                    value={u.assembly_id} 
                    onChange={(e) => {
                      updateUserAssembly(u.id, parseInt(e.target.value)).then(() => loadData());
                    }}
                    style={{ background: 'transparent', border: 'none', padding: 0 }}
                  >
                    {assemblies.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                  </select>
                </td>
                <td style={{ textAlign: 'right' }}>
                  {user?.role === 'root' && (
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button className="btn-icon" onClick={() => handleOpenEdit(u)} title="Modifier"><Edit2 size={18} /></button>
                      <button className="btn-icon" style={{ color: '#fb7185' }} onClick={() => handleDeleteUser(u.id)} title="Supprimer"><Trash2 size={18} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredUsers.length === 0 && !loading && (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Aucun utilisateur trouvé.
          </div>
        )}
      </div>

       {showAddModal && (
        <div className="modal-overlay">
          <div className="glass card modal-content" style={{ width: '450px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3>Nouvel Utilisateur</h3>
              <button className="btn-icon" onClick={() => setShowAddModal(false)}><X size={20}/></button>
            </div>
            
            <form onSubmit={handleAddUser}>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Nom Complet</label>
                  <input 
                    type="text" 
                    placeholder="Nom Complet" 
                    value={newUser.full_name}
                    onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                    required 
                  />
                </div>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Email</label>
                  <input 
                    type="email" 
                    placeholder="Email" 
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    required 
                  />
                </div>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Mot de passe</label>
                  <input 
                    type="password" 
                    placeholder="Mot de passe" 
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    required 
                  />
                </div>
                
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Rôle</label>
                  <select 
                    value={newUser.role_id}
                    onChange={(e) => setNewUser({...newUser, role_id: parseInt(e.target.value)})}
                    required
                  >
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>

                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Assemblée</label>
                  <select 
                    value={newUser.assembly_id}
                    onChange={(e) => setNewUser({...newUser, assembly_id: parseInt(e.target.value)})}
                    required
                  >
                    <option value="">Sélectionner une assemblée</option>
                    {assemblies.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn glass" style={{ flex: 1 }} onClick={() => setShowAddModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Créer le compte</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay">
          <div className="glass card modal-content" style={{ width: '450px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3>Modifier l'Utilisateur</h3>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}><X size={20}/></button>
            </div>
            
            <form onSubmit={handleUpdateUser}>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Nom Complet</label>
                  <input 
                    type="text" 
                    placeholder="Nom Complet" 
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({...editForm, full_name: e.target.value})}
                    required 
                  />
                </div>
                
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Nouveau Mot de passe (Laissez vide pour ne pas changer)</label>
                  <input 
                    type="password" 
                    placeholder="Nouveau mot de passe" 
                    value={editForm.password}
                    onChange={(e) => setEditForm({...editForm, password: e.target.value})}
                  />
                </div>
                
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Rôle</label>
                  <select 
                    value={editForm.role_id}
                    onChange={(e) => setEditForm({...editForm, role_id: parseInt(e.target.value)})}
                    required
                  >
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>

                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Assemblée</label>
                  <select 
                    value={editForm.assembly_id}
                    onChange={(e) => setEditForm({...editForm, assembly_id: parseInt(e.target.value)})}
                    required
                  >
                    {assemblies.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn glass" style={{ flex: 1 }} onClick={() => setShowEditModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
