import React, { useState, useMemo } from 'react';
import { Language, UserSettings, CategoryNode } from '../types';
import { translations } from '../lib/i18n';
import { DEFAULT_CATEGORIES } from '../constants';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  ChevronDown, 
  ChevronRight,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  FolderTree,
  FolderPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CategoriesManagerProps {
  language: Language;
  categories: CategoryNode[];
  onUpdate: (categories: CategoryNode[]) => void;
}

export default function CategoriesManager({ language, categories, onUpdate }: CategoriesManagerProps) {
  const t = translations[language];
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'income' | 'expense'>('expense');
  const [editingNode, setEditingNode] = useState<{ id: string, name: string } | null>(null);
  const [addingChildTo, setAddingChildTo] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState('');

  const addTopLevelCategory = () => {
    if (!newCatName.trim()) return;
    const newCat: CategoryNode = {
      id: Math.random().toString(36).substr(2, 9),
      name: newCatName,
      type: newCatType,
      children: []
    };
    onUpdate([...categories, newCat]);
    setNewCatName('');
  };

  const findAndModify = (nodes: CategoryNode[], id: string, action: (node: CategoryNode) => CategoryNode | null): CategoryNode[] => {
    return nodes.map(node => {
      if (node.id === id) {
        return action(node);
      }
      if (node.children) {
        return { ...node, children: findAndModify(node.children, id, action) };
      }
      return node;
    }).filter(Boolean) as CategoryNode[];
  };

  const deleteNode = (id: string) => {
    if (confirm(t.confirmDelete)) {
      onUpdate(findAndModify(categories, id, () => null));
    }
  };

  const saveRename = () => {
    if (!editingNode) return;
    onUpdate(findAndModify(categories, editingNode.id, (node) => ({ ...node, name: editingNode.name })));
    setEditingNode(null);
  };

  const addChild = (parentId: string) => {
    if (!newSubName.trim()) return;
    const newNode: CategoryNode = {
      id: Math.random().toString(36).substr(2, 9),
      name: newSubName,
      type: 'expense', // Inherited type doesn't really matter for children if we follow parent
      children: []
    };
    
    onUpdate(findAndModify(categories, parentId, (node) => ({
      ...node,
      children: [...(node.children || []), { ...newNode, type: node.type }]
    })));
    
    setNewSubName('');
    setAddingChildTo(null);
  };

  const handleReset = () => {
    if (confirm(t.confirmDelete)) {
      onUpdate(DEFAULT_CATEGORIES);
    }
  };

  const handleDeleteAll = () => {
    const confirmMsg = language === 'es' 
      ? '¿Estás seguro de que deseas eliminar todas las categorías?' 
      : 'Are you sure you want to delete all categories?';
    if (confirm(confirmMsg)) {
      onUpdate([]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
              <FolderTree size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black dark:text-white uppercase tracking-tighter italic">{t.manageCategories}</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{language === 'es' ? 'Personaliza tu estructura financiera' : 'Customize your financial structure'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button 
              onClick={handleReset}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-blue-500 transition-all border border-slate-100 dark:border-slate-800 rounded-xl"
            >
              <RotateCcw size={14} />
              {language === 'es' ? 'Restablecer' : 'Reset'}
            </button>
            <button 
              onClick={handleDeleteAll}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-red-100 dark:border-red-900/30 rounded-xl"
            >
              <Trash2 size={14} />
              {language === 'es' ? 'Eliminar todo' : 'Delete All'}
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input 
            value={newCatName} onChange={e => setNewCatName(e.target.value)}
            placeholder={t.addCategory}
            className="p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 font-bold focus:ring-2 focus:ring-blue-500 transition-all"
          />
          <select 
            value={newCatType} onChange={e => setNewCatType(e.target.value as any)}
            className="p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 font-bold"
          >
            <option value="expense">{t.expense}</option>
            <option value="income">{t.income}</option>
          </select>
          <button onClick={addTopLevelCategory} className="bg-slate-900 dark:bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95 shadow-xl">
            <Plus size={20} />
            {t.addCategory}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <CategoryTreeGroup 
          title={t.incomeAnalysis} 
          type="income" 
          nodes={categories.filter(c => c.type === 'income')} 
          t={t}
          actions={{ deleteNode, setEditingNode, setAddingChildTo }}
        />
        <CategoryTreeGroup 
          title={t.expenseAnalysis} 
          type="expense" 
          nodes={categories.filter(c => c.type === 'expense')} 
          t={t}
          actions={{ deleteNode, setEditingNode, setAddingChildTo }}
        />
      </div>

      <AnimatePresence>
        {editingNode && (
          <Modal onClose={() => setEditingNode(null)}>
            <h3 className="font-black dark:text-white uppercase tracking-widest text-xs text-slate-400 mb-6">{t.rename}</h3>
            <input 
              value={editingNode.name} 
              onChange={e => setEditingNode({ ...editingNode, name: e.target.value })} 
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold mb-6"
              autoFocus
            />
            <div className="flex gap-2">
              <button onClick={() => setEditingNode(null)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.cancel}</button>
              <button onClick={saveRename} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.save}</button>
            </div>
          </Modal>
        )}

        {addingChildTo && (
          <Modal onClose={() => setAddingChildTo(null)}>
            <h3 className="font-black dark:text-white uppercase tracking-widest text-xs text-slate-400 mb-6">{t.addSubCategory}</h3>
            <input 
              value={newSubName} 
              onChange={e => setNewSubName(e.target.value)} 
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold mb-6" 
              placeholder={t.name} autoFocus 
            />
            <div className="flex gap-2">
              <button onClick={() => setAddingChildTo(null)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.cancel}</button>
              <button onClick={() => addChild(addingChildTo)} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.save}</button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function CategoryTreeGroup({ title, nodes, type, t, actions }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-50 dark:border-slate-800">
        <div className={`p-2 rounded-xl bg-opacity-10 ${type === 'income' ? 'bg-emerald-500 text-emerald-500' : 'bg-red-500 text-red-500'}`}>
          {type === 'income' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
        </div>
        <h3 className="font-black dark:text-white uppercase tracking-[0.2em] text-[10px]">{title}</h3>
      </div>
      
      <div className="space-y-4">
        {nodes.map((node: CategoryNode) => (
          <TreeNode key={node.id} node={node} depth={0} t={t} actions={actions} />
        ))}
        {nodes.length === 0 && (
          <div className="py-12 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-[2rem]">
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{t.noTransactions}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TreeNode({ node, depth, t, actions }: { node: CategoryNode, depth: number, t: any, actions: any, key?: string }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const children = node.children || [];
  const hasChildren = children.length > 0;

  return (
    <div className="space-y-2">
      <div className={`group flex items-center justify-between p-4 rounded-2xl transition-all gap-3 ${depth === 0 ? 'bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}>
        <div className="flex items-center gap-3 min-w-0 flex-grow">
          {hasChildren ? (
            <button onClick={() => setIsExpanded(!isExpanded)} className="text-slate-400 hover:text-blue-500 transition-colors p-1 flex-shrink-0">
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : <div className="w-[22px] flex-shrink-0" />}
          <span className={`font-bold dark:text-white truncate ${depth === 0 ? 'text-sm tracking-tight' : 'text-xs text-slate-500 dark:text-slate-400'}`} title={node.name}>
            {node.name}
          </span>
          {hasChildren && !isExpanded && (
            <span className="text-[10px] font-black text-blue-500/50 uppercase tracking-widest flex-shrink-0 ml-1">
              ({children.length})
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-1 flex-shrink-0 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="relative group/tooltip">
            <button 
              onClick={() => actions.setAddingChildTo(node.id)} 
              className="p-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-xl transition-all flex items-center gap-1.5 px-3 group/btn"
              aria-label={t.addSubCategory}
            >
              <Plus size={14} className="stroke-[3px] group-hover/btn:rotate-90 transition-transform flex-shrink-0" />
              <span className="text-[9px] font-black uppercase tracking-widest">N.S.</span>
            </button>
            
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover/tooltip:block bg-slate-900 text-white dark:bg-slate-800 text-[10px] font-black uppercase tracking-widest py-1.5 px-2.5 rounded-lg shadow-xl border border-slate-200/10 whitespace-nowrap z-50 pointer-events-none">
              {t.addSubCategory}
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-800" />
            </div>
          </div>
          
          <button onClick={() => actions.setEditingNode({ id: node.id, name: node.name })} className="p-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white rounded-xl text-slate-400 transition-all" title={t.edit}><Edit2 size={14} /></button>
          <button onClick={() => actions.deleteNode(node.id)} className="p-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-red-600 hover:text-white rounded-xl text-slate-400 transition-all" title={t.delete}><Trash2 size={14} /></button>
        </div>
      </div>
      
      <AnimatePresence>
        {isExpanded && hasChildren && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="ml-8 border-l-2 border-slate-100 dark:border-slate-800 pl-4 space-y-2 overflow-hidden"
          >
            {children.map(child => (
              <TreeNode key={child.id} node={child} depth={depth + 1} t={t} actions={actions} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] p-10 space-y-6 shadow-2xl"
      >
        {children}
      </motion.div>
    </div>
  );
}
