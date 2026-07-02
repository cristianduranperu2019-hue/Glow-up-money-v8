import React, { useState } from 'react';
import { FinancialMetrics, Currency, Transaction, Language } from '../types';
import { translations } from '../lib/i18n';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  TrendingUp, 
  Wallet, 
  PieChart, 
  Target,
  Trash2,
  Settings2,
  PlusCircle,
  X,
  Edit2,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Utensils,
  Car,
  Laptop,
  Heart,
  ShoppingBag,
  Home,
  Coins,
  Calendar,
  Edit3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

interface DashboardProps {
  metrics: FinancialMetrics;
  currency: Currency;
  language: Language;
  onCurrencyChange: (c: Currency) => void;
  onDeleteAll: () => void;
  transactions: Transaction[];
  onManualMetricUpdate: (updates: Partial<FinancialMetrics>) => void;
  uiStyle?: 'ios' | 'android';
  monthlyBudget?: number;
  onMonthlyBudgetChange?: (val: number) => void;
  onAddTransaction?: () => void;
}

export default function Dashboard({ 
  metrics, 
  currency, 
  language,
  onCurrencyChange, 
  onDeleteAll, 
  transactions,
  onManualMetricUpdate,
  uiStyle = 'ios',
  monthlyBudget = 1500000,
  onMonthlyBudgetChange,
  onAddTransaction
}: DashboardProps) {
  const t = translations[language];
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<string | null>(null);
  const [manualValue, setManualValue] = useState('');
  const [usdRate, setUsdRate] = useState<number>(950); // Fallback rate
  const [inputCurrency, setInputCurrency] = useState<Currency>(currency);

  React.useEffect(() => {
    const fetchRate = async () => {
      try {
        const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await res.json();
        setUsdRate(data.rates.CLP);
      } catch (err) {
        console.error('Error fetching rate in dashboard:', err);
      }
    };
    fetchRate();
  }, []);

  const [manualForm, setManualForm] = useState({
    balance: metrics.balance.toString(),
    savingsGoal: metrics.savingsCushion.goal.toString(),
    capitalSavings: metrics.capital.savings.toString(),
    investments: metrics.capital.investments.toString(),
    cash: metrics.capital.cash.toString()
  });

  const incomeT = transactions.filter(tr => tr.type === 'income');
  const expenseT = transactions.filter(tr => tr.type === 'expense');

  const fixedIncome = incomeT.filter(tr => tr.nature === 'fixed').reduce((sum, tr) => sum + tr.total, 0);
  const varIncome = incomeT.filter(tr => tr.nature === 'variable').reduce((sum, tr) => sum + tr.total, 0);
  const fixedExpense = expenseT.filter(tr => tr.nature === 'fixed').reduce((sum, tr) => sum + tr.total, 0);
  const varExpense = expenseT.filter(tr => tr.nature === 'variable').reduce((sum, tr) => sum + tr.total, 0);
  const pendingTransactions = transactions.filter(tr => tr.status === 'pending');
  const totalPending = pendingTransactions.reduce((sum, tr) => sum + tr.total, 0);

  // Categorized expenses
  const expenseByCategory = React.useMemo(() => {
    const categoriesMap: { [cat: string]: number } = {};
    expenseT.forEach(tr => {
      const cat = tr.category || (language === 'es' ? 'Otros' : 'Others');
      categoriesMap[cat] = (categoriesMap[cat] || 0) + tr.total;
    });
    return Object.entries(categoriesMap).map(([name, total]) => ({
      name,
      total,
      percentage: expenseT.length > 0 ? (total / expenseT.reduce((sum, e) => sum + e.total, 0)) * 100 : 0
    })).sort((a, b) => b.total - a.total);
  }, [expenseT, language]);

  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInputValue, setBudgetInputValue] = useState(monthlyBudget.toString());

  const getCategoryMeta = (catName: string) => {
    const name = catName.toLowerCase();
    if (name.includes('comida') || name.includes('feed') || name.includes('food') || name.includes('restaurante')) {
      return { 
        icon: <Utensils size={18} />, 
        color: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300', 
        barColor: 'bg-orange-500' 
      };
    }
    if (name.includes('transporte') || name.includes('car') || name.includes('viaje') || name.includes('travel') || name.includes('pasajes')) {
      return { 
        icon: <Car size={18} />, 
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', 
        barColor: 'bg-blue-500' 
      };
    }
    if (name.includes('tecnología') || name.includes('tech') || name.includes('hardware') || name.includes('software') || name.includes('suscrip')) {
      return { 
        icon: <Laptop size={18} />, 
        color: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300', 
        barColor: 'bg-purple-500' 
      };
    }
    if (name.includes('salud') || name.includes('health') || name.includes('médic') || name.includes('medical') || name.includes('farmac')) {
      return { 
        icon: <Heart size={18} />, 
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', 
        barColor: 'bg-emerald-500' 
      };
    }
    if (name.includes('compras') || name.includes('shop') || name.includes('clothes') || name.includes('ropa') || name.includes('mall')) {
      return { 
        icon: <ShoppingBag size={18} />, 
        color: 'bg-pink-100 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300', 
        barColor: 'bg-pink-500' 
      };
    }
    if (name.includes('hogar') || name.includes('home') || name.includes('arriendo') || name.includes('rent') || name.includes('servicios')) {
      return { 
        icon: <Home size={18} />, 
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', 
        barColor: 'bg-amber-500' 
      };
    }
    return { 
      icon: <Coins size={18} />, 
      color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', 
      barColor: 'bg-slate-500' 
    };
  };

  const handleBudgetSave = () => {
    const val = budgetInputValue.trim() === '' ? 0 : Number(budgetInputValue);
    if (!isNaN(val) && val >= 0 && onMonthlyBudgetChange) {
      onMonthlyBudgetChange(val);
      setIsEditingBudget(false);
    }
  };

  // Sync state budget on update
  React.useEffect(() => {
    setBudgetInputValue(monthlyBudget.toString());
  }, [monthlyBudget]);

  const chartData = [
    { name: t.savingsLabel, value: metrics.capital.savings },
    { name: t.investmentsLabel, value: metrics.capital.investments },
    { name: t.cashLabel, value: metrics.capital.cash },
  ];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onManualMetricUpdate({
      balance: Number(manualForm.balance),
      savingsCushion: {
        ...metrics.savingsCushion,
        goal: Number(manualForm.savingsGoal)
      },
      capital: {
        ...metrics.capital,
        savings: Number(manualForm.capitalSavings),
        investments: Number(manualForm.investments),
        cash: Number(manualForm.cash)
      }
    });
    setIsSettingsOpen(false);
  };

  const openQuickEdit = (metricKey: string, currentVal: number) => {
    setEditingMetric(metricKey);
    setManualValue(currentVal.toString());
    setInputCurrency(currency);
  };

  const handleQuickSave = () => {
    if (!editingMetric) return;
    let val = Number(manualValue);
    
    // Convert if input currency is different from CLP when app expects CLP based values 
    // Actually, all metrics are stored in a base currency (usually CLP in this app's logic, but they are just numbers)
    // If the app is in CLP mode, and user enters USD -> multiply by rate
    // If the app is in USD mode, and user enters USD -> keep as is
    // If the app is in USD mode, and user enters CLP -> divide by rate
    
    if (inputCurrency === 'USD' && currency === 'CLP') {
      val = val * usdRate;
    } else if (inputCurrency === 'CLP' && currency === 'USD') {
      val = val / usdRate;
    }

    const updates: Partial<FinancialMetrics> = {};
    
    if (editingMetric === 'balance') updates.balance = val;
    if (editingMetric === 'savingsGoal') updates.savingsCushion = { ...metrics.savingsCushion, goal: val };
    if (editingMetric === 'capitalSavings') updates.capital = { ...metrics.capital, savings: val };
    if (editingMetric === 'investments') updates.capital = { ...metrics.capital, investments: val };
    if (editingMetric === 'cash') updates.capital = { ...metrics.capital, cash: val };
    if (editingMetric === 'monthlySavings') updates.monthlySavings = val;

    onManualMetricUpdate(updates);
    setEditingMetric(null);
  };

  const formatValue = (val: number) => {
    return currency === 'CLP' 
      ? `$${Math.round(val).toLocaleString('es-CL')}`
      : `u$d ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header Controls */}
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button 
            onClick={() => onCurrencyChange('CLP')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${currency === 'CLP' ? 'bg-white dark:bg-slate-700 shadow-sm text-black dark:text-white' : 'text-slate-400'}`}
          >
            CLP
          </button>
          <button 
            onClick={() => onCurrencyChange('USD')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${currency === 'USD' ? 'bg-white dark:bg-slate-700 shadow-sm text-black dark:text-white' : 'text-slate-400'}`}
          >
            USD
          </button>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
          >
            <Settings2 size={18} />
            {t.settings}
          </button>
          <button 
            onClick={onDeleteAll}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all"
          >
            <Trash2 size={18} />
            {t.delete} {t.all}
          </button>
        </div>
      </div>

      {/* SECCIÓN DE VISUALIZACIÓN MENSUAL EXCLUSIVA (GLOW UP MONTHLY HUB) */}
      <div 
        className={`w-full overflow-hidden transition-all duration-300 ${
          uiStyle === 'ios'
            ? 'p-6 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm'
            : 'p-7 bg-gradient-to-br from-indigo-50/50 to-purple-50/20 dark:from-indigo-950/20 dark:to-purple-950/5 rounded-[1.75rem] border border-indigo-100/50 dark:border-indigo-500/15 shadow-[0_4px_24px_-4px_rgba(99,102,241,0.08)]'
        }`}
      >
        <div className="flex flex-col lg:flex-row gap-8 items-stretch">
          {/* Col 1: Budget Progress & Controls */}
          <div className="flex-1 flex flex-col justify-between">
            <div>
              {/* Badge indicating iOS vs Android theme simulated */}
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    uiStyle === 'ios' 
                      ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-sans' 
                      : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 font-serif'
                  }`}>
                    {uiStyle === 'ios' ? ' iOS Human Interface' : '🤖 Material Design 3'}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>
                
                {/* Visual Indicator of Month */}
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
                  <Calendar size={13} />
                  <span>{language === 'es' ? 'Mes Enfocado: Junio' : 'Focused Month: June'}</span>
                </div>
              </div>

              {/* Title & Edit Controls */}
              <div className="mb-6">
                <p className="text-xs text-slate-400 dark:text-slate-500 font-black tracking-widest uppercase mb-1">
                  {language === 'es' ? 'PRESUPUESTO ASIGNADO' : 'ASSIGNED BUDGET'}
                </p>
                
                {isEditingBudget ? (
                  <div className="flex items-center gap-2 mt-2">
                    <input 
                      type="number" 
                      value={budgetInputValue} 
                      onChange={(e) => setBudgetInputValue(e.target.value)}
                      className={`text-2xl font-black max-w-[200px] bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1 focus:outline-none focus:ring-1 ${
                        uiStyle === 'ios' ? 'focus:ring-black' : 'focus:ring-indigo-500'
                      }`}
                      placeholder="0"
                      autoFocus
                    />
                    <button 
                      onClick={handleBudgetSave}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black text-white transition-all ${
                        uiStyle === 'ios' ? 'bg-black hover:bg-slate-850 dark:bg-slate-100 dark:text-black dark:hover:bg-slate-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/10'
                      }`}
                    >
                      {language === 'es' ? 'Guardar' : 'Save'}
                    </button>
                    <button 
                      onClick={() => setIsEditingBudget(false)}
                      className="px-2 py-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                    >
                      {language === 'es' ? 'Cancelar' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2 mt-1 group">
                    <h3 className="text-3xl md:text-4xl font-black dark:text-white leading-none">
                      {formatValue(monthlyBudget)}
                    </h3>
                    <button 
                      onClick={() => setIsEditingBudget(true)}
                      className="text-slate-400 hover:text-blue-500 hover:scale-110 active:scale-95 transition-all p-1 rounded-lg"
                      title={language === 'es' ? 'Modificar límite de presupuesto' : 'Edit budget limit'}
                    >
                      <Edit3 size={15} />
                    </button>
                  </div>
                )}
              </div>

              {/* Progress Bar (Gastado vs Disponible) */}
              {(() => {
                const totalExpenses = fixedExpense + varExpense;
                const budgetRatio = monthlyBudget > 0 ? totalExpenses / monthlyBudget : (totalExpenses > 0 ? 1 : 0);
                const budgetPercentage = monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0;
                return (
                  <div className="space-y-3 mt-6">
                    <div className="flex justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                      <div>
                        <span className="opacity-70 font-medium">{language === 'es' ? 'Gastado: ' : 'Spent: '}</span>
                        <span className="font-extrabold text-red-500">{formatValue(totalExpenses)}</span>
                      </div>
                      <div className="text-right">
                        <span className="opacity-70 font-medium">{language === 'es' ? 'Disponible: ' : 'Remaining: '}</span>
                        <span className={`font-extrabold ${monthlyBudget - totalExpenses >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                          {formatValue(monthlyBudget - totalExpenses)}
                        </span>
                      </div>
                    </div>

                    {/* Progress Tracks */}
                    <div className={`w-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden relative ${
                      uiStyle === 'ios' ? 'h-3 rounded-full' : 'h-4.5 rounded-[10px]'
                    }`}>
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(budgetPercentage, 100)}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className={`h-full relative rounded-full ${
                          budgetRatio > 0.85 
                            ? 'bg-gradient-to-r from-red-500 to-rose-600' 
                            : budgetRatio > 0.5 
                              ? 'bg-gradient-to-r from-amber-400 to-orange-500' 
                              : uiStyle === 'ios' 
                                ? 'bg-gradient-to-r from-blue-500 to-sky-400' 
                                : 'bg-gradient-to-r from-indigo-500 to-violet-500'
                        }`}
                      />
                    </div>

                    <div className="flex justify-between items-center pt-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      <span>0%</span>
                      <span className={`px-2 py-0.5 rounded-md ${
                        budgetRatio > 0.85 ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-500'
                      }`}>
                        {budgetPercentage.toFixed(0)}% {language === 'es' ? 'consumido' : 'consumed'}
                      </span>
                      <span>100%</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Quick Helper Banner */}
            <div className={`mt-6 p-4 rounded-xl flex items-center gap-3 transition-colors ${
              uiStyle === 'ios' 
                ? 'bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/10' 
                : 'bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/10 dark:border-indigo-500/5'
            }`}>
              <AlertCircle size={18} className="text-indigo-500 shrink-0" />
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                {language === 'es' 
                  ? 'Estás visualizando exclusivamente los gastos de Junio 2026. Los filtros ahíslan automáticamente registros anteriores o futuros para evitar ruidos de información.'
                  : 'You are viewing June 2026 transactions exclusively. Subscriptions and variable inputs are isolated month-by-month for complete fiscal accuracy.'
                }
              </p>
            </div>
          </div>

          {/* Vertical Separator */}
          <div className="hidden lg:block w-[1px] bg-slate-100 dark:bg-slate-850" />

          {/* Col 2: Desglose Categorizado de Gastos con Despliegue Interactivo */}
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-black tracking-widest uppercase mb-4">
                {language === 'es' ? 'DESGLOSE DE GASTOS' : 'EXPENSES BREAKDOWN'}
              </p>

              {expenseByCategory.length === 0 ? (
                <div className="text-center py-10">
                  <Coins size={36} className="text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-bold">
                    {language === 'es' ? 'No hay transacciones registradas para Junio' : 'No transactions found for June'}
                  </p>
                  <button 
                    onClick={onAddTransaction}
                    className="mt-3 text-[10px] font-black uppercase text-blue-500 hover:underline"
                  >
                    + {language === 'es' ? 'Agregar Gasto en este Mes' : 'Add Expense for this Month'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {expenseByCategory.map((cat) => {
                    const meta = getCategoryMeta(cat.name);
                    const isExpanded = expandedCategory === cat.name;
                    const matchingT = expenseT.filter(t => (t.category || (language === 'es' ? 'Otros' : 'Others')) === cat.name);

                    return (
                      <div 
                        key={cat.name}
                        className={`rounded-xl transition-all border duration-200 overflow-hidden ${
                          isExpanded 
                            ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' 
                            : 'bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 border-slate-100 dark:border-slate-800/40 shadow-xs'
                        }`}
                      >
                        <button
                          onClick={() => setExpandedCategory(isExpanded ? null : cat.name)}
                          className="w-full flex items-center justify-between p-3.5 focus:outline-none"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.color}`}>
                              {meta.icon}
                            </div>
                            <div className="text-left">
                              <h4 className="text-xs font-black dark:text-white capitalize">{cat.name}</h4>
                              <p className="text-[10px] text-slate-400 font-bold">
                                {matchingT.length} {matchingT.length === 1 ? (language === 'es' ? 'transacción' : 'txn') : (language === 'es' ? 'transacciones' : 'txns')}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className="text-xs font-bold dark:text-white block">{formatValue(cat.total)}</span>
                              <span className="text-[9px] text-slate-400 font-semibold">{cat.percentage.toFixed(0)}%</span>
                            </div>
                            <div className="text-slate-400">
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                          </div>
                        </button>

                        {/* Expandable item sub-list showing detailed transactions */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/20 text-xs divide-y divide-slate-100 dark:divide-slate-800/40"
                            >
                              {matchingT.map(txn => (
                                <div key={txn.id} className="p-3 pl-14 flex justify-between items-center text-[11px] hover:bg-slate-100/30 dark:hover:bg-slate-800/40 transition-colors">
                                  <div>
                                    <p className="font-bold dark:text-slate-200 capitalize">{txn.merchantName || (language === 'es' ? 'Gasto' : 'Expense')}</p>
                                    <p className="text-[9px] text-slate-400 font-medium">
                                      {new Date(txn.date).toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' })}
                                      {txn.subCategory ? ` • ${txn.subCategory}` : ''}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${txn.status === 'pending' ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                                    <span className="font-extrabold dark:text-white">{formatValue(txn.total)}</span>
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Actions at bottom */}
            {expenseByCategory.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex justify-between items-center">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  {language === 'es' ? 'Suma de Categorías' : 'Unified Sum'}
                </p>
                <div className="text-right">
                  <span className="text-sm font-black dark:text-indigo-400 text-indigo-700">
                    {formatValue(expenseByCategory.reduce((sum, c) => sum + c.total, 0))}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <MetricCard 
          label={t.flow} 
          value={formatValue(metrics.cashFlow)} 
          toolTip={t.flowDesc}
          icon={<TrendingUp size={20} className="text-blue-500" />}
          onEdit={() => openQuickEdit('flowAdjust', metrics.cashFlow)}
        />
        <MetricCard 
          label={t.balance} 
          value={formatValue(metrics.balance)} 
          toolTip={t.balanceDesc}
          icon={<Wallet size={20} className="text-indigo-500" />}
          onEdit={() => openQuickEdit('balance', metrics.balance)}
        />
        <MetricCard 
          label={t.pending} 
          value={formatValue(totalPending)} 
          toolTip={language === 'es' ? "Total de gastos pendientes de pago." : "Total pending expenses to be paid."}
          icon={<AlertCircle size={20} className="text-amber-500" />}
          subValue={`${pendingTransactions.length} ${language === 'es' ? 'pendientes' : 'pending'}`}
          colorClass="border-amber-500/20 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-900/10"
        />
        <MetricCard 
          label={t.savings} 
          value={formatValue(metrics.savingsCushion.current)} 
          subValue={`${t.savingsGoal}: ${formatValue(metrics.savingsCushion.goal)}`}
          usdValue={currency === 'CLP' ? `u$d ${(metrics.savingsCushion.current / usdRate).toFixed(2)}` : null}
          progress={(metrics.savingsCushion.current / metrics.savingsCushion.goal) * 100}
          icon={<Target size={20} className="text-purple-500" />}
          onEdit={() => openQuickEdit('savingsGoal', metrics.savingsCushion.goal)}
        />
        <MetricCard 
          label={t.monthlySavings} 
          value={formatValue(metrics.monthlySavings)} 
          icon={<PieChart size={20} className="text-emerald-500" />}
          onEdit={() => openQuickEdit('monthlySavings', metrics.monthlySavings)}
        />
      </div>

      {/* Breakdown Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreakdownCard 
          title={t.incomeAnalysis}
          fixed={fixedIncome}
          variable={varIncome}
          total={fixedIncome + varIncome}
          pending={incomeT.filter(tr => tr.status === 'pending').reduce((sum, tr) => sum + tr.total, 0)}
          currency={currency}
          type="income"
          language={language}
        />
        <BreakdownCard 
          title={t.expenseAnalysis}
          fixed={fixedExpense}
          variable={varExpense}
          total={fixedExpense + varExpense}
          pending={expenseT.filter(tr => tr.status === 'pending').reduce((sum, tr) => sum + tr.total, 0)}
          currency={currency}
          type="expense"
          language={language}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-sm border border-slate-100 dark:border-slate-800">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">{t.netWorth}</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#94a3b8' }} 
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', background: '#1e293b', color: 'white' }}
                />
                <Bar dataKey="value" radius={[12, 12, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3b82f6', '#6366f1', '#a855f7'][index % 3]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-[2.5rem] p-8 shadow-xl flex flex-col justify-between overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full -mr-16 -mt-16 blur-2xl"></div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] opacity-40 mb-6">{t.assetBreakdown}</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-white/10 dark:border-slate-200">
                <span className="text-sm opacity-60">{t.savingsLabel}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{formatValue(metrics.capital.savings)}</span>
                  <button onClick={() => openQuickEdit('capitalSavings', metrics.capital.savings)} className="p-1 hover:bg-white/10 rounded"><Edit2 size={12} /></button>
                </div>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-white/10 dark:border-slate-200">
                <span className="text-sm opacity-60">{t.investmentsLabel}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{formatValue(metrics.capital.investments)}</span>
                  <button onClick={() => openQuickEdit('investments', metrics.capital.investments)} className="p-1 hover:bg-white/10 rounded"><Edit2 size={12} /></button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm opacity-60">{t.cashLabel}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{formatValue(metrics.capital.cash)}</span>
                  <button onClick={() => openQuickEdit('cash', metrics.capital.cash)} className="p-1 hover:bg-white/10 rounded"><Edit2 size={12} /></button>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-8">
            <span className="text-[10px] uppercase tracking-widest opacity-40 block mb-1">{t.totalAssets}</span>
            <span className="text-4xl font-mono font-light">{formatValue(metrics.capital.total)}</span>
          </div>
        </div>
      </div>

      {/* Manual Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold dark:text-white">{t.fullAdjustment}</h3>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all">
                  <X size={20} className="dark:text-white" />
                </button>
              </div>
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <AdjustmentField label={t.balance} val={manualForm.balance} onChange={v => setManualForm({...manualForm, balance: v})} />
                <AdjustmentField label={t.savingsGoal} val={manualForm.savingsGoal} onChange={v => setManualForm({...manualForm, savingsGoal: v})} />
                <AdjustmentField label={t.savingsLabel} val={manualForm.capitalSavings} onChange={v => setManualForm({...manualForm, capitalSavings: v})} />
                <AdjustmentField label={t.investmentsLabel} val={manualForm.investments} onChange={v => setManualForm({...manualForm, investments: v})} />
                <AdjustmentField label={t.cashLabel} val={manualForm.cash} onChange={v => setManualForm({...manualForm, cash: v})} />
                
                <button type="submit" className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all">
                  {t.save}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {editingMetric && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl space-y-6"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-black uppercase tracking-widest text-[10px] text-slate-400">{t.quickEdit}</h3>
                  <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button 
                      onClick={() => setInputCurrency('CLP')}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all ${inputCurrency === 'CLP' ? 'bg-white dark:bg-slate-700 shadow-sm text-black dark:text-white' : 'text-slate-400'}`}
                    >
                      CLP
                    </button>
                    <button 
                      onClick={() => setInputCurrency('USD')}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all ${inputCurrency === 'USD' ? 'bg-white dark:bg-slate-700 shadow-sm text-black dark:text-white' : 'text-slate-400'}`}
                    >
                      USD
                    </button>
                  </div>
                </div>
                <h2 className="text-xl font-bold dark:text-white truncate">
                  {editingMetric === 'savingsGoal' ? t.savingsGoal : 
                   editingMetric === 'capitalSavings' ? t.savingsLabel :
                   editingMetric === 'investments' ? t.investmentsLabel :
                   editingMetric === 'cash' ? t.cashLabel : editingMetric}
                </h2>
              </div>

              <div className="space-y-6">
                <div className="relative">
                  <input 
                    type="number" value={manualValue} onChange={e => setManualValue(e.target.value)}
                    className="w-full p-6 pt-8 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-3xl outline-none focus:ring-4 focus:ring-blue-500/20 text-3xl font-mono font-light transition-all"
                  />
                  <div className="absolute top-4 left-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {t.amount} ({inputCurrency})
                  </div>
                  {inputCurrency === 'USD' && currency === 'CLP' && (
                    <div className="absolute top-4 right-6 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      ~ ${Math.round(Number(manualValue) * usdRate).toLocaleString()} CLP
                    </div>
                  )}
                  {inputCurrency === 'CLP' && currency === 'USD' && (
                    <div className="absolute top-4 right-6 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      ~ u$d {(Number(manualValue) / usdRate).toFixed(2)}
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setEditingMetric(null)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all hover:bg-slate-200 dark:hover:bg-slate-700">{t.cancel}</button>
                  <button onClick={handleQuickSave} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-95">{t.save}</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AdjustmentField({ label, val, onChange }: any) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</label>
      <input type="number" value={val} onChange={e => onChange(e.target.value)} className="w-full p-3 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-xl border border-slate-100 dark:border-slate-700 outline-none" />
    </div>
  );
}

function MetricCard({ label, value, subValue, usdValue, icon, progress, onEdit, toolTip, colorClass }: any) {
  return (
    <div className={`rounded-[2rem] p-6 shadow-sm border flex flex-col justify-between gap-4 group hover:border-blue-500/30 transition-all duration-300 relative ${colorClass || 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'}`}>
      <div className="flex justify-between items-start">
        <div className={`p-3 rounded-2xl group-hover:scale-110 transition-transform ${colorClass ? 'bg-white/50 dark:bg-black/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
          {icon}
        </div>
        <div className="flex gap-2">
           {toolTip && (
             <div className="group/tip relative mt-2">
                <AlertCircle size={14} className="text-slate-300 cursor-help" />
                <div className="absolute bottom-full right-0 mb-2 w-48 p-3 bg-slate-800 text-white text-[10px] rounded-xl opacity-0 group-hover/tip:opacity-100 transition-opacity pointer-events-none z-10 shadow-xl backdrop-blur-md border border-white/10">
                   {toolTip}
                </div>
             </div>
           )}
           {onEdit && (
             <button onClick={onEdit} className="p-2 text-slate-300 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-all">
               <Edit2 size={14} />
             </button>
           )}
        </div>
      </div>
      <div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{label}</h4>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-mono font-medium dark:text-white">{value}</span>
          {usdValue && <span className="text-[10px] font-bold text-emerald-500 mb-0.5">{usdValue}</span>}
        </div>
        {subValue && <p className="text-[11px] text-slate-400 mt-1">{subValue}</p>}
      </div>
      {progress !== undefined && (
        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, progress)}%` }}
            className="h-full bg-slate-900 dark:bg-blue-500 rounded-full"
          />
        </div>
      )}
    </div>
  );
}

function BreakdownCard({ title, fixed, variable, total, pending, currency, type, language }: any) {
  const format = (v: number) => {
    return currency === 'CLP' ? `$${v.toLocaleString()}` : `u$d ${v.toFixed(2)}`;
  };
  const t = translations[language];
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">{title}</h3>
        <button 
          onClick={() => setExpanded(!expanded)}
          className="text-[10px] bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-full font-bold uppercase tracking-widest text-slate-500 hover:text-black dark:hover:text-white transition-all underline decoration-1 underline-offset-4"
        >
          {expanded ? t.seeLess : t.seeMore}
        </button>
      </div>
      <div className="flex items-end gap-4 mb-4">
        <span className={`text-4xl font-mono font-bold dark:text-white ${type === 'income' ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
          {format(total)}
        </span>
        {pending > 0 && (
          <div className="flex items-center gap-1.5 px-2 py-1 bg-amber-50 dark:bg-amber-900/40 rounded-full mb-1">
             <Clock size={10} className="text-amber-500" />
             <span className="text-[10px] font-black text-amber-500 uppercase tracking-tighter">{format(pending)} {t.pending}</span>
          </div>
        )}
      </div>
      
      <AnimatePresence>
        {expanded && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden space-y-3 pt-4 border-t border-slate-50 dark:border-slate-800 mt-4"
          >
            <div className="flex justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{t.fixed}</span>
              <span className="font-mono text-sm dark:text-white">{format(fixed)}</span>
            </div>
            <div className="flex justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{t.variable}</span>
              <span className="font-mono text-sm dark:text-white">{format(variable)}</span>
            </div>
            {pending > 0 && (
              <div className="flex justify-between p-4 bg-amber-50/50 dark:bg-amber-900/10 rounded-2xl border border-amber-100/50 dark:border-amber-900/20">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-600">{t.pending}</span>
                <span className="font-mono text-sm text-amber-600">{format(pending)}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
