import React from 'react';
import { Transaction, Language } from '../types';
import { translations } from '../lib/i18n';
import { 
  ShoppingBag, 
  Smartphone, 
  Clapperboard, 
  Coffee, 
  Bus, 
  HelpCircle,
  Clock,
  Trash2,
  MinusCircle,
  PlusCircle,
  TrendingUp,
  Tag,
  Activity,
  FileCheck,
  Edit,
  Bell
} from 'lucide-react';
import { motion } from 'motion/react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, deleteDoc, writeBatch, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';

interface TransactionListProps {
  transactions: Transaction[];
  userId: string;
  language: Language;
  categories: any[];
}

export default function TransactionList({ transactions, userId, language, categories }: TransactionListProps) {
  const t_i18n = translations[language];
  const [filterType, setFilterType] = React.useState<'all' | 'pending' | 'paid'>('all');
  const [editingTransaction, setEditingTransaction] = React.useState<Transaction | null>(null);
  
  const handleDeleteIndividual = async (id: string) => {
    if (!confirm(t_i18n.confirmDelete)) return;
    const path = `users/${userId}/transactions/${id}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'transactions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'paid' ? 'pending' : 'paid';
    const path = `users/${userId}/transactions/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', userId, 'transactions', id), { 
        status: newStatus,
        updatedAt: serverTimestamp() 
      } as any);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteByCategory = async (category: string) => {
    if (!confirm(t_i18n.confirmDelete)) return;
    const path = `users/${userId}/transactions`;
    try {
      const q = query(collection(db, 'users', userId, 'transactions'), where('category', '==', category));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const filtered = transactions.filter(t => {
    if (filterType === 'all') return true;
    return t.status === filterType;
  });

  const totals = filtered.reduce((acc, t) => {
    if (t.type === 'income') acc.income += t.total;
    else acc.expense += t.total;
    return acc;
  }, { income: 0, expense: 0 });

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2.5rem] flex items-center justify-center text-slate-300 dark:text-slate-600 shadow-inner">
          <Clock size={48} />
        </div>
        <div className="space-y-1">
          <h3 className="text-xl font-bold dark:text-white font-sans tracking-tight">{t_i18n.noTransactions}</h3>
        </div>
      </div>
    );
  }

  const grouped = filtered.reduce((acc, t) => {
    const cat = t.category || 'Otros';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(t);
    return acc;
  }, {} as Record<string, Transaction[]>);

  return (
    <div className="space-y-12 pb-20 font-sans">
      <div className="flex flex-col gap-8 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden">
        {/* Abstract Background Decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full -ml-32 -mb-32 blur-3xl" />

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative">
          <div>
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400">{t_i18n.activity}</h2>
            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest opacity-60">
              {language === 'es' ? 'Gestión y control de registros' : 'Record management and control'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">{language === 'es' ? 'Total Filtrado' : 'Filtered Total'}</p>
                <p className={`text-xl font-black italic ${totals.income - totals.expense >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                  {totals.income - totals.expense >= 0 ? '+' : ''}${(totals.income - totals.expense).toLocaleString('es-CL')}
                </p>
              </div>
              <div className="w-[1px] h-10 bg-slate-100 dark:bg-slate-800" />
              <span className="text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-5 py-2.5 rounded-2xl uppercase tracking-[0.2em] shadow-sm">
                {filtered.length} {language === 'es' ? 'Registros' : 'Records'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-[1.5rem] border border-slate-100 dark:border-slate-700 relative">
          <button 
            onClick={() => setFilterType('all')}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${filterType === 'all' ? 'bg-white dark:bg-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none text-blue-600 border border-slate-100 dark:border-slate-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Activity size={14} />
            {language === 'es' ? 'Todos' : 'All'}
          </button>
          <button 
            onClick={() => setFilterType('pending')}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${filterType === 'pending' ? 'bg-white dark:bg-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none text-orange-500 border border-slate-100 dark:border-slate-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Clock size={14} />
            {t_i18n.pending}
          </button>
          <button 
            onClick={() => setFilterType('paid')}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${filterType === 'paid' ? 'bg-white dark:bg-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none text-emerald-500 border border-slate-100 dark:border-slate-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <FileCheck size={14} />
            {t_i18n.paid}
          </button>
        </div>
      </div>

      <div className="space-y-16">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="space-y-6">
            <div className="flex justify-between items-center px-4">
              <div className="flex items-center gap-3">
                 <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                 <h3 className="text-lg font-bold tracking-tight dark:text-white">
                  {category}
                </h3>
              </div>
              <button 
                onClick={() => handleDeleteByCategory(category)}
                className="text-[10px] font-black text-red-500/50 hover:text-red-500 transition-colors uppercase tracking-widest flex items-center gap-1.5"
              >
                <Trash2 size={12} />
                {language === 'es' ? 'Limpiar Categoría' : 'Clear Category'}
              </button>
            </div>
            <div className="grid gap-4">
              {items.map((t, i) => (
                <TransactionRow 
                  key={t.id} 
                  transaction={t} 
                  index={i} 
                  onDelete={() => handleDeleteIndividual(t.id)} 
                  onEdit={() => setEditingTransaction(t)}
                  onToggleStatus={() => handleToggleStatus(t.id, t.status || 'paid')} 
                  language={language} 
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {editingTransaction && (
        <EditTransactionModal 
          transaction={editingTransaction} 
          onClose={() => setEditingTransaction(null)} 
          userId={userId} 
          language={language} 
          categories={categories}
        />
      )}
    </div>
  );
}

const TransactionRow: React.FC<{ transaction: Transaction; index: number; onDelete: () => void; onEdit: () => void; onToggleStatus: () => void; language: Language }> = ({ transaction: t, index, onDelete, onEdit, onToggleStatus, language }) => {
  const t_i18n = translations[language];
  const getIcon = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes('comida') || cat.includes('restaurante')) return <Coffee size={18} />;
    if (cat.includes('tecnologia') || cat.includes('tech')) return <Smartphone size={18} />;
    if (cat.includes('reparar') || cat.includes('componentes') || cat.includes('reparación')) return <Smartphone size={18} />;
    if (cat.includes('transporte') || cat.includes('uber') || cat.includes('auto') || cat.includes('pasajes')) return <Bus size={18} />;
    if (cat.includes('ropa') || cat.includes('shopping')) return <ShoppingBag size={18} />;
    if (cat.includes('entretenimiento') || cat.includes('ocio')) return <Clapperboard size={18} />;
    if (cat.includes('gym')) return <Activity size={18} />;
    if (cat.includes('suscripciones')) return <MinusCircle size={18} />;
    if (cat.includes('venta') || cat.includes('ingreso') || cat.includes('taller')) return <PlusCircle size={18} />;
    if (cat.includes('ayuda') || cat.includes('donacion')) return <HelpCircle size={18} />;
    if (t.type === 'income') return <TrendingUp size={18} />;
    return <Tag size={18} />;
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.03 }}
      className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between group hover:border-blue-500/20 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-500"
    >
      <div className="flex items-center gap-6">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 ${t.type === 'income' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-blue-600 group-hover:text-white group-hover:rotate-12'}`}>
          {getIcon(t.category)}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h4 className="text-sm font-bold dark:text-white tracking-tight">{t.merchantName}</h4>
            <span className={`text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest ${t.nature === 'fixed' ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-500 dark:text-indigo-300' : 'bg-amber-50 dark:bg-amber-900/40 text-amber-500 dark:text-amber-300'}`}>
              {t.nature === 'fixed' ? t_i18n.fixed : t_i18n.variable}
            </span>
            <button 
              onClick={(e) => { e.stopPropagation(); onToggleStatus(); }}
              className={`
                text-[10px] px-4 py-1.5 rounded-full font-black uppercase tracking-widest transition-all duration-300 
                hover:scale-110 active:scale-95 shadow-sm
                ${t.status === 'paid' 
                  ? 'bg-emerald-500 text-white shadow-emerald-500/20' 
                  : 'bg-orange-500 text-white shadow-orange-500/20 animate-pulse'
                }
              `}
              title={language === 'es' ? 'Cambiar estado' : 'Toggle status'}
            >
              {t.status === 'paid' ? t_i18n.paid : t_i18n.pending}
            </button>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">{t.subCategory || t.category}</span>
            <div className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700"></div>
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest opacity-60 leading-none">
              {new Date(t.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
            </span>
            {t.paymentDate && (
              <>
                <div className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700"></div>
                <div className="flex items-center gap-1">
                  <Clock size={10} className="text-orange-400" />
                  <span className="text-[10px] text-orange-400 font-black uppercase tracking-widest leading-none">
                    {new Date(t.paymentDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </>
            )}
            {t.reminder && (
              <div className="flex items-center justify-center p-1 bg-blue-50 dark:bg-blue-900/20 rounded-full">
                <Bell size={10} className="text-blue-500" />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className={`text-xl font-black italic flex items-center justify-end gap-1 ${t.type === 'income' ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
            {t.type === 'income' ? '+' : '-'}
            {t.currency === 'CLP' ? `$${Math.round(t.total).toLocaleString('es-CL')}` : `${t.total.toFixed(2)} USD`}
          </div>
          <span className="text-[9px] text-slate-400 uppercase tracking-[0.2em] font-black opacity-30 leading-none">vía {t.source}</span>
        </div>
        <div className="flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0">
          <button onClick={onEdit} className="p-3 text-slate-400 hover:text-blue-500 bg-slate-50 dark:bg-slate-800 md:bg-transparent hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-2xl transition-all">
            <Edit size={18} />
          </button>
          <button onClick={onDelete} className="p-3 text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 md:bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all">
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

const EditTransactionModal: React.FC<{ 
  transaction: Transaction; 
  onClose: () => void; 
  userId: string; 
  language: Language;
  categories: any[];
}> = ({ transaction, onClose, userId, language, categories }) => {
  const t_i18n = translations[language];
  const [form, setForm] = React.useState({
    merchantName: transaction.merchantName,
    total: transaction.total,
    date: transaction.date,
    category: transaction.category,
    subCategory: transaction.subCategory || '',
    type: transaction.type,
    nature: transaction.nature,
    status: transaction.status,
    paymentDate: transaction.paymentDate || '',
    reminder: transaction.reminder || false
  });

  const [saving, setSaving] = React.useState(false);

  const availableSubCategories = React.useMemo(() => {
    const selectedCat = categories.find(c => c.name === form.category);
    return selectedCat?.children || [];
  }, [form.category, categories]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const path = `users/${userId}/transactions/${transaction.id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', userId, 'transactions', transaction.id), {
        ...form,
        total: Number(form.total),
        updatedAt: serverTimestamp()
      } as any);
      await batch.commit();
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800"
      >
        <div className="p-8 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold dark:text-white uppercase italic tracking-tighter">{t_i18n.edit}</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t_i18n.updateRegistration}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <MinusCircle size={20} className="text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleUpdate} className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.merchant}</label>
              <input 
                type="text" value={form.merchantName} onChange={e => setForm({...form, merchantName: e.target.value})}
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.amount}</label>
              <input 
                type="number" value={form.total} onChange={e => setForm({...form, total: Number(e.target.value)})}
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.date}</label>
              <input 
                type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})}
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.category}</label>
              <select 
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
                value={form.category}
                onChange={e => setForm({...form, category: e.target.value, subCategory: ''})}
              >
                {categories.map((c:any) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.subCategory}</label>
              <select 
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
                value={form.subCategory}
                onChange={e => setForm({...form, subCategory: e.target.value})}
              >
                <option value="">N/A</option>
                {availableSubCategories.map((sc: any) => <option key={sc.id} value={sc.name}>{sc.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.paymentDate}</label>
              <input 
                type="date" value={form.paymentDate} onChange={e => setForm({...form, paymentDate: e.target.value})}
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.type}</label>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                <button type="button" onClick={() => setForm({...form, type: 'expense'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.type === 'expense' ? 'bg-white dark:bg-slate-700 text-red-500 shadow-sm' : 'text-slate-400'}`}>{t_i18n.expense}</button>
                <button type="button" onClick={() => setForm({...form, type: 'income'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.type === 'income' ? 'bg-white dark:bg-slate-700 text-emerald-500 shadow-sm' : 'text-slate-400'}`}>{t_i18n.income}</button>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.nature}</label>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                <button type="button" onClick={() => setForm({...form, nature: 'fixed'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.nature === 'fixed' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-400'}`}>{t_i18n.fixed}</button>
                <button type="button" onClick={() => setForm({...form, nature: 'variable'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.nature === 'variable' ? 'bg-white dark:bg-slate-700 text-orange-500 shadow-sm' : 'text-slate-400'}`}>{t_i18n.variable}</button>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t_i18n.status}</label>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                <button type="button" onClick={() => setForm({...form, status: 'paid'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.status === 'paid' ? 'bg-white dark:bg-slate-700 text-emerald-500 shadow-sm' : 'text-slate-400'}`}>{t_i18n.paid}</button>
                <button type="button" onClick={() => setForm({...form, status: 'pending'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${form.status === 'pending' ? 'bg-white dark:bg-slate-700 text-orange-500 shadow-sm' : 'text-slate-400'}`}>{t_i18n.pending}</button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
            <span className="text-xs font-bold dark:text-white flex-1">{t_i18n.reminder}</span>
            <button 
              type="button"
              onClick={() => setForm({...form, reminder: !form.reminder})}
              className={`w-12 h-6 rounded-full transition-all relative ${form.reminder ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <motion.div 
                animate={{ x: form.reminder ? 24 : 4 }}
                className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
              />
            </button>
          </div>

          <div className="flex gap-4">
            <button type="button" onClick={onClose} className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">{t_i18n.cancel}</button>
            <button type="submit" disabled={saving} className="flex-[2] py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-500/20 transition-all disabled:opacity-50">
              {saving ? '...' : t_i18n.save}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

