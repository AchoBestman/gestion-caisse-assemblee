import Database from '@tauri-apps/plugin-sql';

let db: Database | null = null;

export const getDb = async () => {
  if (!db) {
    db = await Database.load('sqlite:church.db');
  }
  return db;
};

export interface Title {
  id: number;
  name: string;
  is_active: number;
  sort_order: number;
}

export interface Transaction {
  id: number;
  title_id: number;
  title_name?: string;
  date: string;
  type: string;
  amount: number;
  is_exempt: number;
  percentage?: number;
  is_active?: number;
  exercise_id?: number | null;
  description?: string;
}

export interface Exercise {
  id: number;
  month: number;
  year: number;
  libelle: string;
  assembly_id: number;
}

export const loginUser = async (email: string, password: string) => {
  const sqlite = await getDb();
  const users = await sqlite.select<any[]>(
    `SELECT u.*, r.slug as role, a.nom as assembly_name 
     FROM users u
     JOIN role_users ru ON u.id = ru.user_id
     JOIN roles r ON ru.role_id = r.id
     JOIN assemblies a ON u.assembly_id = a.id
     WHERE u.email = ? AND u.password = ?`,
    [email, password]
  );
  
  if (users.length > 0) {
    const u = users[0];
    return {
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      role: u.role,
      assembly_id: u.assembly_id,
      assembly_name: u.assembly_name
    };
  }
  return null;
};

export const fetchTransactions = async (assembly_id: number) => {
  const sqlite = await getDb();
  const query = `
    SELECT c.*, t.name as title_name, t.is_active
    FROM caisses c
    JOIN titles t ON c.title_id = t.id
    WHERE c.assembly_id = ?
    ORDER BY c.date DESC, c.id DESC
  `;

  const results = await sqlite.select<Transaction[]>(query, [assembly_id]);
  
  // Identify all exercise IDs in these results to calculate bases
  const uniqueExIds = [...new Set(results.map(r => r.exercise_id).filter(id => id !== null))];
  const bases = new Map<number, number>();
  
  for (const id of uniqueExIds) {
    if (id) {
       const b = await getTitheBase(assembly_id, undefined, id);
       bases.set(id, b);
    }
  }

  return results.map(tx => {
    if ((tx.type === 'dime' || tx.type === 'missionnaire') && tx.exercise_id && tx.percentage) {
      const b = bases.get(tx.exercise_id) || 0;
      return { ...tx, amount: (tx.percentage / 100) * b };
    }
    return tx;
  });
};

export const addTransaction = async (data: Omit<Transaction, 'id' | 'title_name' | 'is_active'>, assembly_id: number) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'INSERT INTO caisses (title_id, date, type, amount, is_exempt, percentage, assembly_id, exercise_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [data.title_id, data.date, data.type, data.amount, data.is_exempt || 0, data.percentage || null, assembly_id, data.exercise_id || null, data.description || '']
  );
};

export const addBatchTransactions = async (transactions: Omit<Transaction, 'id' | 'title_name' | 'is_active'>[], assembly_id: number, exercise_id?: number) => {
  const sqlite = await getDb();
  for (const tx of transactions) {
     await sqlite.execute(
      'INSERT INTO caisses (title_id, date, type, amount, is_exempt, percentage, assembly_id, exercise_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [tx.title_id, tx.date, tx.type, tx.amount, tx.is_exempt || 0, tx.percentage || null, assembly_id, exercise_id || tx.exercise_id || null, tx.description || '']
    );
  }
};

export const updateTransaction = async (id: number, data: Omit<Transaction, 'id' | 'title_name' | 'is_active'>) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'UPDATE caisses SET title_id = ?, date = ?, type = ?, amount = ?, is_exempt = ?, percentage = ?, exercise_id = ?, description = ? WHERE id = ?',
    [data.title_id, data.date, data.type, data.amount, data.is_exempt || 0, data.percentage || null, data.exercise_id || null, data.description || '', id]
  );
};

export const deleteTransaction = async (id: number) => {
  const sqlite = await getDb();
  return await sqlite.execute('DELETE FROM caisses WHERE id = ?', [id]);
};

export const getTitheBase = async (assembly_id: number, datePrefix?: string, exerciseId?: number) => {
  const sqlite = await getDb();
  let query = 'SELECT SUM(amount) as total FROM caisses WHERE type = "increase" AND is_exempt = 0 AND assembly_id = ?';
  const params: any[] = [assembly_id];
  
  if (exerciseId) {
    query += ' AND exercise_id = ?';
    params.push(exerciseId);
  } else if (datePrefix) {
    query += ' AND date LIKE ?';
    params.push(`${datePrefix}%`);
  }
  
  const result = await sqlite.select<{ total: number }[]>(query, params);
  return result[0]?.total || 0;
};

export const fetchTitles = async () => {
  const sqlite = await getDb();
  return await sqlite.select<Title[]>('SELECT * FROM titles ORDER BY sort_order ASC, name ASC');
};

export const addTitle = async (name: string) => {
  const sqlite = await getDb();
  const resOrder = await sqlite.select<any[]>('SELECT MAX(sort_order) as max_order FROM titles');
  const nextOrder = (resOrder[0]?.max_order || 0) + 1;
  return await sqlite.execute('INSERT INTO titles (name, sort_order) VALUES (?, ?)', [name, nextOrder]);
};

export const addTitleSimple = async (name: string) => {
  const sqlite = await getDb();
  const resOrder = await sqlite.select<any[]>('SELECT MAX(sort_order) as max_order FROM titles');
  const nextOrder = (resOrder[0]?.max_order || 0) + 1;
  await sqlite.execute('INSERT OR IGNORE INTO titles (name, sort_order) VALUES (?, ?)', [name, nextOrder]);
  const res = await sqlite.select<{id: number}[]>('SELECT id FROM titles WHERE name = ?', [name]);
  return res[0].id;
};

export const updateTitle = async (id: number, name: string) => {
  const sqlite = await getDb();
  return await sqlite.execute('UPDATE titles SET name = ? WHERE id = ?', [name, id]);
};

export const updateTitleStatus = async (id: number, isActive: number) => {
  const sqlite = await getDb();
  return await sqlite.execute('UPDATE titles SET is_active = ? WHERE id = ?', [isActive, id]);
};

export const updateTitleOrder = async (titleId: number, newOrder: number) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'UPDATE titles SET sort_order = ? WHERE id = ?',
    [newOrder, titleId]
  );
};

export const deleteTitle = async (id: number) => {
  const sqlite = await getDb();
  const linked = await sqlite.select<{ count: number }[]>(
    'SELECT COUNT(*) as count FROM caisses WHERE title_id = ?',
    [id]
  );

  if (linked[0].count > 0) {
    throw new Error("Ce titre est lié à des transactions et ne peut pas être supprimé.");
  }

  return await sqlite.execute('DELETE FROM titles WHERE id = ?', [id]);
};

export const getStats = async (assembly_id: number) => {
  const sqlite = await getDb();
  
  const now = new Date();
  const currentMonthPrefix = now.toISOString().slice(0, 7); // YYYY-MM
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthPrefix = lastMonthDate.toISOString().slice(0, 7);

  const calculateForPeriod = async (prefix: string | null, exerciseId?: number) => {
    const base = await getTitheBase(assembly_id, prefix || undefined, exerciseId);
    
    let incParams: any[] = [assembly_id];
    let expParams: any[] = [assembly_id];
    let dynParams: any[] = [assembly_id];

    let incQuery = 'SELECT SUM(amount) as total FROM caisses WHERE type = "increase" AND assembly_id = ?';
    let staticExpQuery = 'SELECT SUM(amount) as total FROM caisses WHERE type = "decrease" AND assembly_id = ?';
    let dynamicExpQuery = 'SELECT percentage FROM caisses WHERE (type = "dime" OR type = "missionnaire") AND assembly_id = ?';

    if (exerciseId) {
      incQuery += ' AND exercise_id = ?';
      staticExpQuery += ' AND exercise_id = ?';
      dynamicExpQuery += ' AND exercise_id = ?';
      incParams.push(exerciseId);
      expParams.push(exerciseId);
      dynParams.push(exerciseId);
    } else if (prefix) {
      incQuery += ' AND date LIKE ?';
      staticExpQuery += ' AND date LIKE ?';
      dynamicExpQuery += ' AND date LIKE ?';
      incParams.push(`${prefix}%`);
      expParams.push(`${prefix}%`);
      dynParams.push(`${prefix}%`);
    }

    const [incRes, staticRes, dynamicRes] = await Promise.all([
      sqlite.select<{ total: number }[]>(incQuery, incParams),
      sqlite.select<{ total: number }[]>(staticExpQuery, expParams),
      sqlite.select<{ percentage: number }[]>(dynamicExpQuery, dynParams)
    ]);

    const inc = incRes[0]?.total || 0;
    const staticExp = staticRes[0]?.total || 0;
    const dynamicExp = dynamicRes.reduce((acc, curr) => acc + (curr.percentage / 100) * base, 0);
    
    return { income: inc, expenses: staticExp + dynamicExp };
  };

  // Find latest exercise
  const latestEx = await sqlite.select<Exercise[]>(
    'SELECT * FROM exercises WHERE assembly_id = ? ORDER BY year DESC, month DESC LIMIT 1',
    [assembly_id]
  );

  let current, last, periodLabel;

  if (latestEx.length > 0) {
    const ex = latestEx[0];
    periodLabel = ex.libelle;
    current = await calculateForPeriod(null, ex.id);
    
    const prevEx = await sqlite.select<Exercise[]>(
      'SELECT * FROM exercises WHERE assembly_id = ? AND (year < ? OR (year = ? AND month < ?)) ORDER BY year DESC, month DESC LIMIT 1',
      [assembly_id, ex.year, ex.year, ex.month]
    );
    last = prevEx.length > 0 ? await calculateForPeriod(null, prevEx[0].id) : { income: 0, expenses: 0 };
  } else {
    periodLabel = "Mois en cours";
    current = await calculateForPeriod(currentMonthPrefix);
    last = await calculateForPeriod(lastMonthPrefix);
  }

  const allTxs = await fetchTransactions(assembly_id);
  const globalBalance = allTxs.reduce((sum, tx) => sum + (tx.type === 'increase' ? tx.amount : -tx.amount), 0);

  const calcGrowth = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 100);
  };

  return {
    income: current.income,
    expenses: current.expenses,
    balance: globalBalance,
    periodLabel,
    incomeGrowth: calcGrowth(current.income, last.income),
    expensesGrowth: calcGrowth(current.expenses, last.expenses),
    balanceGrowth: calcGrowth(current.income - current.expenses, last.income - last.expenses)
  };
};

export const fetchAssemblies = async () => {
  const sqlite = await getDb();
  return await sqlite.select<any[]>('SELECT * FROM assemblies ORDER BY nom ASC');
};

export const addAssembly = async (name: string) => {
  const sqlite = await getDb();
  return await sqlite.execute('INSERT INTO assemblies (nom) VALUES (?)', [name]);
};

export const updateAssembly = async (id: number, name: string) => {
  const sqlite = await getDb();
  return await sqlite.execute('UPDATE assemblies SET nom = ? WHERE id = ?', [name, id]);
};

export const deleteAssembly = async (id: number) => {
  const sqlite = await getDb();
  
  // Check for linked users
  const users = await sqlite.select<{ count: number }[]>('SELECT COUNT(*) as count FROM users WHERE assembly_id = ?', [id]);
  if (users[0].count > 0) {
    throw new Error("Cette assemblée est liée à des utilisateurs et ne peut pas être supprimée.");
  }

  // Check for linked transactions
  const txs = await sqlite.select<{ count: number }[]>('SELECT COUNT(*) as count FROM caisses WHERE assembly_id = ?', [id]);
  if (txs[0].count > 0) {
    throw new Error("Cette assemblée est liée à des transactions et ne peut pas être supprimée.");
  }

  return await sqlite.execute('DELETE FROM assemblies WHERE id = ?', [id]);
};

export const fetchUsers = async () => {
  const sqlite = await getDb();
  return await sqlite.select<any[]>(`
    SELECT u.*, r.name as role_name, a.nom as assembly_name, r.id as role_id
    FROM users u
    JOIN role_users ru ON u.id = ru.user_id
    JOIN roles r ON ru.role_id = r.id
    JOIN assemblies a ON u.assembly_id = a.id
    ORDER BY u.full_name ASC
  `);
};

export const fetchRoles = async () => {
  const sqlite = await getDb();
  return await sqlite.select<any[]>('SELECT * FROM roles ORDER BY name ASC');
};

export const addUser = async (data: any) => {
  const sqlite = await getDb();
  
  // Create user
  const userRes = await sqlite.execute(
    'INSERT INTO users (email, full_name, password, assembly_id) VALUES (?, ?, ?, ?)',
    [data.email, data.full_name, data.password, data.assembly_id || 1]
  );
  
  const userId = userRes.lastInsertId;

  // Add role
  return await sqlite.execute(
    'INSERT INTO role_users (role_id, user_id) VALUES (?, ?)',
    [data.role_id, userId]
  );
};

export const deleteUser = async (id: number) => {
  const sqlite = await getDb();
  await sqlite.execute('DELETE FROM role_users WHERE user_id = ?', [id]);
  return await sqlite.execute('DELETE FROM users WHERE id = ?', [id]);
};

export const updateUserRole = async (userId: number, roleId: number) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'UPDATE role_users SET role_id = ? WHERE user_id = ?',
    [roleId, userId]
  );
};

export const updateUserAssembly = async (userId: number, assemblyId: number) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'UPDATE users SET assembly_id = ? WHERE id = ?',
    [assemblyId, userId]
  );
};

export const updateUser = async (id: number, data: { full_name?: string, password?: string, email?: string }) => {
  const sqlite = await getDb();
  const fields: string[] = [];
  const params: any[] = [];

  if (data.full_name) {
    fields.push('full_name = ?');
    params.push(data.full_name);
  }
  if (data.password) {
    fields.push('password = ?');
    params.push(data.password);
  }
  if (data.email) {
    fields.push('email = ?');
    params.push(data.email);
  }

  if (fields.length === 0) return;

  params.push(id);
  const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
  return await sqlite.execute(query, params);
};

export const fetchExercises = async (assembly_id: number) => {
  const sqlite = await getDb();
  return await sqlite.select<Exercise[]>('SELECT * FROM exercises WHERE assembly_id = ? ORDER BY year DESC, month DESC', [assembly_id]);
};

export const addExercise = async (data: Omit<Exercise, 'id'>) => {
  const sqlite = await getDb();
  return await sqlite.execute(
    'INSERT INTO exercises (month, year, libelle, assembly_id) VALUES (?, ?, ?, ?)',
    [data.month, data.year, data.libelle, data.assembly_id]
  );
};

export const updateExercise = async (id: number, libelle: string) => {
  const sqlite = await getDb();
  return await sqlite.execute('UPDATE exercises SET libelle = ? WHERE id = ?', [libelle, id]);
};

export const deleteExercise = async (id: number) => {
  const sqlite = await getDb();
  const linked = await sqlite.select<{ count: number }[]>(
    'SELECT COUNT(*) as count FROM caisses WHERE exercise_id = ?',
    [id]
  );
  if (linked[0].count > 0) {
    throw new Error("Cet exercice est lié à des transactions et ne peut pas être supprimé.");
  }
  return await sqlite.execute('DELETE FROM exercises WHERE id = ?', [id]);
};

export const fetchTransactionsByExercise = async (exercise_id: number, assembly_id: number) => {
  const sqlite = await getDb();
  const base = await getTitheBase(assembly_id, undefined, exercise_id);
  const query = `
    SELECT c.*, t.name as title_name, t.is_active
    FROM caisses c
    JOIN titles t ON c.title_id = t.id
    WHERE c.exercise_id = ? AND c.assembly_id = ?
    ORDER BY c.date DESC, c.id DESC
  `;

  const results = await sqlite.select<Transaction[]>(query, [exercise_id, assembly_id]);
  return results.map(tx => {
    if ((tx.type === 'dime' || tx.type === 'missionnaire') && tx.percentage) {
      return { ...tx, amount: (tx.percentage / 100) * base };
    }
    return tx;
  });
};

export const getExerciseStats = async (exerciseId: number, assembly_id: number) => {
  const sqlite = await getDb();
  
  const currentEx = await sqlite.select<Exercise[]>('SELECT * FROM exercises WHERE id = ?', [exerciseId]);
  if (currentEx.length === 0) return null;
  const ex = currentEx[0];

  const calculateForExercise = async (id: number) => {
    const base = await getTitheBase(assembly_id, undefined, id);
    let incQuery = 'SELECT SUM(amount) as total FROM caisses WHERE type = "increase" AND assembly_id = ? AND exercise_id = ?';
    let staticExpQuery = 'SELECT SUM(amount) as total FROM caisses WHERE type = "decrease" AND assembly_id = ? AND exercise_id = ?';
    let dynamicExpQuery = 'SELECT percentage FROM caisses WHERE (type = "dime" OR type = "missionnaire") AND assembly_id = ? AND exercise_id = ?';
    
    const [incRes, staticRes, dynamicRes] = await Promise.all([
      sqlite.select<{ total: number }[]>(incQuery, [assembly_id, id]),
      sqlite.select<{ total: number }[]>(staticExpQuery, [assembly_id, id]),
      sqlite.select<{ percentage: number }[]>(dynamicExpQuery, [assembly_id, id])
    ]);

    const inc = incRes[0]?.total || 0;
    const staticExp = staticRes[0]?.total || 0;
    const dynamicExp = dynamicRes.reduce((acc, curr) => acc + (curr.percentage / 100) * base, 0);
    
    return { income: inc, expenses: staticExp + dynamicExp, titheBase: base };
  };

  const currentStats = await calculateForExercise(exerciseId);
  
  // Find previous exercise
  const prevEx = await sqlite.select<Exercise[]>(
    'SELECT * FROM exercises WHERE assembly_id = ? AND (year < ? OR (year = ? AND month < ?)) ORDER BY year DESC, month DESC LIMIT 1',
    [assembly_id, ex.year, ex.year, ex.month]
  );
  
  const lastStats = prevEx.length > 0 ? await calculateForExercise(prevEx[0].id) : { income: 0, expenses: 0, titheBase: 0 };

  const calcGrowth = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 100);
  };

  return {
    income: currentStats.income,
    expenses: currentStats.expenses,
    balance: currentStats.income - currentStats.expenses,
    titheBase: currentStats.titheBase,
    incomeGrowth: calcGrowth(currentStats.income, lastStats.income),
    expensesGrowth: calcGrowth(currentStats.expenses, lastStats.expenses),
    balanceGrowth: calcGrowth(currentStats.income - currentStats.expenses, lastStats.income - lastStats.expenses)
  };
};
