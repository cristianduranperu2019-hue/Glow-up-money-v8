import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Menu, 
  LogOut, 
  Sun, 
  Moon, 
  Settings, 
  Bell,
  Database,
  LayoutDashboard,
  ShieldCheck,
  Activity,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  ArrowRightLeft,
  TrendingDown,
  Target,
  Wallet,
  Tags,
  Languages
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, FinancialMetrics, Currency, UserSettings, ActiveTab, Language } from './types';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import DataProcessor from './components/DataProcessor';
import Backup from './components/Backup';
import { FlowDetail, BalanceDetail, SavingsDetail, AnalysisDetail } from './components/CategoryDetails';
import CategoriesManager from './components/CategoriesManager';
import { MarketRates } from './components/MarketRates';
import { translations } from './lib/i18n';
import { auth, db, signInWithGoogle, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy, serverTimestamp, writeBatch, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';

import { DEFAULT_CATEGORIES } from './constants';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Filtering
  const [selectedMonth, setSelectedMonth] = useState(5); // June (0-indexed)
  const [selectedYear, setSelectedYear] = useState(2026); // Default 2026

  // UI State & Native Emulation Switch
  const [uiStyle, setUiStyle] = useState<'ios' | 'android'>('ios');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(true);

  // User Preferences / Settings
  const [currency, setCurrency] = useState<Currency>('CLP');
  const [monthlyBudget, setMonthlyBudget] = useState<number>(1500000);
  const [language, setLanguage] = useState<Language>('es');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [customApiKey, setCustomApiKey] = useState('');
  const [customCategories, setCustomCategories] = useState<UserSettings['customCategories']>(DEFAULT_CATEGORIES);
  const [manualMetrics, setManualMetrics] = useState<Partial<FinancialMetrics>>({});

  const t = translations[language];

  // Optimized Theme Management
  useEffect(() => {
    const root = document.documentElement;
    const savedTheme = localStorage.getItem('glow-up-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Determine initial theme
    const initialIsDark = savedTheme ? savedTheme === 'dark' : prefersDark;
    
    setIsDarkMode(initialIsDark);
    
    if (initialIsDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Add CSS transition after initial load to avoid flash
    setTimeout(() => {
      root.classList.add('transition-theme');
    }, 100);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('glow-up-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('glow-up-theme', 'light');
    }

    if (user) {
      const settingsRef = doc(db, 'users', user.uid, 'config', 'settings');
      setDoc(settingsRef, { isDarkMode }, { merge: true }).catch(console.error);
    }
  }, [isDarkMode, user]);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  // Load User Data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currUser) => {
      setUser(currUser);
      if (currUser) {
        // Load Settings
        const settingsRef = doc(db, 'users', currUser.uid, 'config', 'settings');
        const settingsSnap = await getDoc(settingsRef);
        if (settingsSnap.exists()) {
          const data = settingsSnap.data() as UserSettings | any;
          setCurrency(data.preferredCurrency || 'CLP');
          setIsDarkMode(typeof data.isDarkMode === 'boolean' ? data.isDarkMode : isDarkMode);
          setLanguage(data.language || 'es');
          setCustomApiKey(data.geminiApiKey || '');
          setManualMetrics(data.manualMetrics || {});
          if (data.customCategories && data.customCategories.length > 0) {
            setCustomCategories(data.customCategories);
          }
          if (data.uiStyle) {
            setUiStyle(data.uiStyle);
          }
          if (typeof data.monthlyBudget === 'number') {
            setMonthlyBudget(data.monthlyBudget);
          } else {
            setMonthlyBudget(data.preferredCurrency === 'USD' ? 2000 : 1500000);
          }
        }

        // Real-time Transactions
        const q = query(collection(db, 'users', currUser.uid, 'transactions'), orderBy('date', 'desc'));
        const unsubTransactions = onSnapshot(q, (snapshot) => {
          const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
          setTransactions(docs);
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'transactions'));
        
        setLoading(false);
        return () => unsubTransactions();
      } else {
        setLoading(false);
        setTransactions([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Migration and sync categories
  useEffect(() => {
    if (user && !loading && customCategories.length > 0) {
      const oldCategoryNames = ['Comida', 'Transporte', 'Salario', 'Inversiones'];
      const currentNames = customCategories.map(c => c.name);
      
      // If the user only has the 4 basic old categories, migrate them to the new GLOW UP default
      if (currentNames.length <= 5 && oldCategoryNames.every(name => currentNames.includes(name)) && !currentNames.includes('Tecnología')) {
        console.log("Migrating to GLOW UP MONEY default categories...");
        setCustomCategories(DEFAULT_CATEGORIES);
        
        // Persist the migration
        const settingsRef = doc(db, 'users', user.uid, 'config', 'settings');
        setDoc(settingsRef, {
          customCategories: DEFAULT_CATEGORIES
        }, { merge: true }).catch(err => console.error("Migration failed:", err));
      }
    }
  }, [user, loading, customCategories]);

  // Save Settings when they change
  useEffect(() => {
    if (user && !loading) {
      const saveSettings = async () => {
        try {
          const settings: UserSettings | any = {
            preferredCurrency: currency,
            isDarkMode,
            language,
            geminiApiKey: customApiKey,
            manualMetrics,
            customCategories,
            uiStyle,
            monthlyBudget
          };
          await setDoc(doc(db, 'users', user.uid, 'config', 'settings'), settings, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/config/settings`);
        }
      };
      saveSettings();
    }
  }, [currency, isDarkMode, language, customApiKey, manualMetrics, customCategories, uiStyle, monthlyBudget, user, loading]);

  // Derived Metrics
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      // Strict monthly filtering: only show transactions executed in the selected month
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });
  }, [transactions, selectedMonth, selectedYear]);

  const metrics = useMemo<FinancialMetrics>(() => {
    const expenses = filteredTransactions.filter(t => t.type === 'expense');
    const income = filteredTransactions.filter(t => t.type === 'income');
    
    const totalExpenses = expenses.reduce((sum, t) => sum + t.total, 0);
    const totalIncome = income.reduce((sum, t) => sum + t.total, 0);
    
    const calculatedCashFlow = totalIncome - totalExpenses;
    
    const baseSavings = manualMetrics.capital?.savings || 0;
    const baseInvestments = manualMetrics.capital?.investments || 0;
    const baseCash = manualMetrics.capital?.cash || 0;

    const totalAssets = baseSavings + baseInvestments + baseCash;

    return {
      cashFlow: calculatedCashFlow,
      balance: manualMetrics.balance ?? calculatedCashFlow,
      savingsCushion: {
        current: baseSavings,
        goal: manualMetrics.savingsCushion?.goal || 5000000
      },
      capital: {
        savings: baseSavings,
        investments: baseInvestments,
        cash: baseCash,
        total: totalAssets
      },
      monthlySavings: manualMetrics.monthlySavings ?? (calculatedCashFlow > 0 ? calculatedCashFlow : 0)
    };
  }, [filteredTransactions, manualMetrics]);

  const handleDeleteAll = async () => {
    if (!user || !confirm('¿ESTÁS SEGURO? Esta acción borrará permanentemente todos tus datos financieros.')) return;
    try {
      const path = `users/${user.uid}/transactions`;
      const snapshot = await getDocs(collection(db, path));
      const batch = writeBatch(db);
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
      setManualMetrics({});
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'transactions-all');
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-600 rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
          </div>
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-slate-400 animate-pulse">GLOW UP MONEY</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-white via-slate-50 to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md space-y-12 text-center">
          <div className="space-y-4">
            <h1 className="text-6xl font-black italic tracking-tighter dark:text-white">
              GLOW UP <span className="text-blue-600">MONEY</span>
            </h1>
            <p className="text-slate-500 uppercase text-[10px] tracking-[0.5em] font-bold">Domina tu libertad financiera con Glow Up Intelligence</p>
          </div>
          <button 
            onClick={signInWithGoogle}
            className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-[2rem] font-bold flex items-center justify-center gap-4 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl shadow-blue-500/10"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Empezar ahora
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans transition-colors duration-500 pb-20 md:pb-0">
      {/* Sidebar - Hidden on mobile */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarCollapsed ? 88 : 280 }}
        className="fixed left-0 top-0 bottom-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 z-50 hidden md:flex flex-col p-4 transition-all duration-300"
      >
        <div className="flex items-center gap-3 px-3 py-6 mb-8 overflow-hidden">
          <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
            <Activity className="text-white" size={20} />
          </div>
          {!isSidebarCollapsed && (
            <span className="font-black italic tracking-tighter dark:text-white text-xl uppercase">GLOW UP MONEY</span>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden pr-1 select-none">
          <SidebarItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={20} />} label={t.dashboard} collapsed={isSidebarCollapsed} />
          <SidebarItem active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={<Database size={20} />} label={t.activity} collapsed={isSidebarCollapsed} />
          <SidebarItem active={activeTab === 'process'} onClick={() => setActiveTab('process')} icon={<Plus size={20} />} label={t.addData} collapsed={isSidebarCollapsed} />
          <SidebarItem active={activeTab === 'backup'} onClick={() => setActiveTab('backup')} icon={<ShieldCheck size={20} />} label={t.backup} collapsed={isSidebarCollapsed} />
          <SidebarItem active={activeTab === 'categories-manager'} onClick={() => setActiveTab('categories-manager')} icon={<Tags size={20} />} label={t.manageCategories} collapsed={isSidebarCollapsed} />
          <SidebarItem active={activeTab === 'market'} onClick={() => setActiveTab('market')} icon={<TrendingUp size={20} />} label={t.market} collapsed={isSidebarCollapsed} />
          
          <div className="mt-8 mb-2">
            {!isSidebarCollapsed && (
              <button 
                onClick={() => setIsCategoriesExpanded(!isCategoriesExpanded)}
                className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600"
              >
                {t.categories}
                {isCategoriesExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            )}
            
            <AnimatePresence>
              {(isCategoriesExpanded || isSidebarCollapsed) && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-1 overflow-hidden">
                  <SidebarItem active={activeTab === 'flow'} onClick={() => setActiveTab('flow')} icon={<ArrowRightLeft size={18} />} label={t.flow} collapsed={isSidebarCollapsed} sub />
                  <SidebarItem active={activeTab === 'balance'} onClick={() => setActiveTab('balance')} icon={<Wallet size={18} />} label={t.balance} collapsed={isSidebarCollapsed} sub />
                  <SidebarItem active={activeTab === 'savings'} onClick={() => setActiveTab('savings')} icon={<Target size={18} />} label={t.savings} collapsed={isSidebarCollapsed} sub />
                  <SidebarItem active={activeTab === 'income-analysis'} onClick={() => setActiveTab('income-analysis')} icon={<Plus size={18} />} label={t.incomeAnalysis} collapsed={isSidebarCollapsed} sub />
                  <SidebarItem active={activeTab === 'expense-analysis'} onClick={() => setActiveTab('expense-analysis')} icon={<TrendingDown size={18} />} label={t.expenseAnalysis} collapsed={isSidebarCollapsed} sub />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        <div className="pt-4 border-t border-slate-50 dark:border-slate-800 space-y-1">
          <SidebarItem active={false} onClick={() => signOut(auth)} icon={<LogOut size={20} />} label={t.logout} collapsed={isSidebarCollapsed} variant="danger" />
        </div>

        <button 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full p-1 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-all z-[60]"
        >
          {isSidebarCollapsed ? <ChevronRight size={14} className="dark:text-white" /> : <ChevronLeft size={14} className="dark:text-white" />}
        </button>
      </motion.aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 h-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/50 dark:border-slate-800/50 rounded-[2.5rem] z-[100] flex items-center justify-around px-4 shadow-2xl shadow-blue-500/10">
        <MobileNavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={22} />} />
        <MobileNavButton active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={<Database size={22} />} />
        <button 
          onClick={() => setActiveTab('process')}
          className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-xl shadow-blue-500/30 -translate-y-6 border-4 border-slate-50 dark:border-slate-950 transition-transform active:scale-90"
        >
          <Plus size={28} />
        </button>
        <MobileNavButton active={activeTab === 'backup'} onClick={() => setActiveTab('backup')} icon={<ShieldCheck size={22} />} />
        <MobileNavButton active={activeTab === 'market'} onClick={() => setActiveTab('market')} icon={<TrendingUp size={22} />} />
      </nav>

      {/* Main Content */}
      <main 
        className="flex-1 w-full px-4 md:px-6 py-6 md:py-8"
        style={{ 
          marginLeft: window.innerWidth >= 768 ? (isSidebarCollapsed ? 88 : 280) : 0, 
          transition: 'margin-left 0.3s ease' 
        }}
      >
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 md:mb-10">
          <div>
            <h2 className="text-xl md:text-2xl font-bold dark:text-white">
              {activeTab === 'dashboard' ? t.dashboard : t[activeTab as keyof typeof translations['es']]}
            </h2>
            <p className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              {new Date().toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:gap-4 w-full sm:w-auto">
            {/* iOS vs Android Simulation Toggle */}
            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
              <button 
                onClick={() => setUiStyle('ios')}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all ${uiStyle === 'ios' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-extrabold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                <span> iOS (HIG)</span>
              </button>
              <button 
                onClick={() => setUiStyle('android')}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all ${uiStyle === 'android' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm font-extrabold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                <span>🤖 Android (MD3)</span>
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-3 px-4 py-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
               <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
               <span className="text-[10px] font-black tracking-widest text-slate-400">CLAVE IA ACTIVA</span>
            </div>

            <div className="flex items-center gap-2 md:gap-3 pl-0 sm:pl-4 border-l-0 sm:border-l border-slate-100 dark:border-slate-800">
               <div className="text-right hidden sm:block">
                  <p className="text-xs md:text-sm font-black dark:text-white leading-none mb-1">{user.displayName || 'Glow Up User'}</p>
                  <p className="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest opacity-60">PRO</p>
               </div>
               
               <button 
                  onClick={toggleDarkMode}
                  className="p-2 md:p-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-blue-600 dark:hover:text-white transition-all shadow-sm border border-slate-100 dark:border-slate-700"
               >
                  {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
               </button>

               <div className="w-8 h-8 md:w-10 md:h-10 bg-slate-200 dark:bg-slate-800 rounded-xl md:rounded-2xl overflow-hidden ring-2 ring-white dark:ring-slate-900 shadow-sm shrink-0">
                  <img src={user.photoURL || `https://api.dicebear.com/7.x/shapes/svg?seed=${user.email}`} alt="Avatar" className="w-full h-full object-cover" />
               </div>
            </div>

            {/* Language Selector relocated from sidebar */}
            <div className="flex gap-1.5 p-1 bg-slate-50 dark:bg-slate-800 rounded-2xl items-center border border-slate-100 dark:border-slate-800 shadow-xs">
              <button onClick={() => setLanguage('es')} className={`p-1.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-[9px] font-black uppercase tracking-wider transition-all ${language === 'es' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-400 hover:text-slate-600'}`}>
                <Languages size={12} /> ES
              </button>
              <button onClick={() => setLanguage('en')} className={`p-1.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-[9px] font-black uppercase tracking-wider transition-all ${language === 'en' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-400 hover:text-slate-600'}`}>
                <Languages size={12} /> EN
              </button>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="flex-1 pb-24 md:pb-0">
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-3 md:p-4 rounded-2xl md:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center gap-2 md:gap-3 bg-slate-50 dark:bg-slate-800/50 p-2 px-3 md:px-4 rounded-xl md:rounded-2xl border border-slate-100 dark:border-slate-700">
                    <select 
                      value={selectedMonth} 
                      onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                      className="bg-transparent font-black dark:text-white outline-none cursor-pointer text-xs md:text-sm hover:text-blue-500 transition-colors appearance-none"
                    >
                      {(language === 'es' ? 
                        ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] : 
                        ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                      ).map((m, i) => (
                        <option key={m} value={i} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{m}</option>
                      ))}
                    </select>
                    <div className="w-[1px] h-3 md:h-4 bg-slate-200 dark:bg-slate-700" />
                    <select 
                      value={selectedYear} 
                      onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="bg-transparent font-black dark:text-white outline-none cursor-pointer text-xs md:text-sm hover:text-blue-500 transition-colors appearance-none"
                    >
                      {[2024, 2025, 2026, 2027].map(y => (
                        <option key={y} value={y} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{y}</option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400 hidden sm:block">{t.month} / {t.year}</div>
                </div>

                <Dashboard 
                  metrics={metrics} 
                  currency={currency} 
                  language={language}
                  onCurrencyChange={setCurrency}
                  onDeleteAll={handleDeleteAll}
                  transactions={filteredTransactions}
                  onManualMetricUpdate={setManualMetrics}
                  uiStyle={uiStyle}
                  monthlyBudget={monthlyBudget}
                  onMonthlyBudgetChange={setMonthlyBudget}
                  onAddTransaction={() => setActiveTab('process')}
                />
              </div>
            )}
            
            {activeTab === 'transactions' && <TransactionList transactions={transactions} userId={user.uid} language={language} categories={customCategories} />}
            {activeTab === 'process' && <DataProcessor onResult={() => setActiveTab('transactions')} preferredCurrency={currency} customApiKey={customApiKey} categories={customCategories} language={language} />}
            {activeTab === 'backup' && <Backup transactions={transactions} onImportSuccess={() => setActiveTab('transactions')} apiKey={customApiKey} onApiKeyChange={setCustomApiKey} language={language} />}
            
            {activeTab === 'flow' && <FlowDetail transactions={filteredTransactions} metrics={metrics} currency={currency} language={language} onAddData={() => setActiveTab('process')} />}
            {activeTab === 'balance' && <BalanceDetail metrics={metrics} currency={currency} language={language} />}
            {activeTab === 'savings' && <SavingsDetail metrics={metrics} currency={currency} language={language} onUpdate={setManualMetrics} />}
            {activeTab === 'income-analysis' && <AnalysisDetail transactions={filteredTransactions} currency={currency} type="income" />}
            {activeTab === 'expense-analysis' && <AnalysisDetail transactions={filteredTransactions} currency={currency} type="expense" />}
            {activeTab === 'categories-manager' && <CategoriesManager language={language} categories={customCategories} onUpdate={setCustomCategories} />}
            {activeTab === 'market' && <MarketRates language={language} t={t} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Android Material Design 3 Floating Action Button (FAB) */}
      {uiStyle === 'android' && activeTab !== 'process' && (
        <motion.button
          initial={{ scale: 0, opacity: 0, y: 50 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setActiveTab('process')}
          className="fixed bottom-28 md:bottom-8 right-6 md:right-8 w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-200 dark:from-indigo-600 dark:to-indigo-500 text-indigo-900 dark:text-white rounded-[1.25rem] shadow-[0_8px_30px_rgb(99,102,241,0.3)] flex items-center justify-center border border-indigo-200/50 dark:border-indigo-500/30 z-[110] group transition-all"
          id="android-fab-button"
        >
          <Plus size={28} className="group-hover:rotate-90 transition-transform duration-300" />
        </motion.button>
      )}
    </div>
  );
}

function MobileNavButton({ active, onClick, icon }: any) {
  return (
    <button 
      onClick={onClick}
      className={`p-4 rounded-2xl transition-all ${active ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-600'}`}
    >
      {icon}
    </button>
  );
}

function SidebarItem({ active, onClick, icon, label, collapsed, sub = false, variant = 'default' }: any) {
  return (
    <button 
      onClick={onClick}
      className={`
        w-full flex items-center gap-4 transition-all relative overflow-hidden group
        ${collapsed ? 'justify-center py-4 rounded-2xl' : 'px-4 py-3.5 rounded-2xl'}
        ${active 
          ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xl shadow-slate-900/10 dark:shadow-blue-600/10' 
          : 'text-slate-400 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }
        ${variant === 'danger' ? 'hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10' : ''}
        ${sub ? 'pl-10 text-xs' : ''}
      `}
    >
      <div className={`${active ? 'scale-110' : 'group-hover:scale-110'} transition-transform shrink-0`}>
        {icon}
      </div>
      {!collapsed && (
        <span className={`font-bold transition-all ${sub ? 'opacity-70' : ''}`}>
          {label}
        </span>
      )}
      {active && !collapsed && (
        <motion.div layoutId="active-indicator" className="absolute left-0 w-1 h-6 bg-blue-400 rounded-r-full" />
      )}
    </button>
  );
}

function ChevronDown({ size }: { size: number }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    >
      <path d="m6 9 6 6 6-6"/>
    </svg>
  );
}

