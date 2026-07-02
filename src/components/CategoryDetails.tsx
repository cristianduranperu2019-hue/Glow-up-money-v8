import React from 'react';
import { Transaction, Currency, FinancialMetrics, Language } from '../types';
import { ArrowUpRight, ArrowDownRight, TrendingUp, Info, Wallet, Landmark, ChevronDown, ChevronRight, DollarSign, RefreshCw, Sliders, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { translations } from '../lib/i18n';

interface DetailProps {
  transactions: Transaction[];
  metrics: FinancialMetrics;
  currency: Currency;
  language: Language;
  onAddData?: () => void;
}

export function FlowDetail({ transactions, metrics, currency, language, onAddData }: DetailProps) {
  const t = translations[language];
  const incomes = transactions.filter(tr => tr.type === 'income');
  const expenses = transactions.filter(tr => tr.type === 'expense');

  const format = (v: number) => currency === 'CLP' ? `$${v.toLocaleString()}` : `u$d ${v.toFixed(2)}`;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">{t.flowTitle}</h3>
          {onAddData && (
            <button 
              onClick={onAddData}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
            >
              <TrendingUp size={16} />
              {t.addData}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{t.income}</span>
            <p className="text-3xl font-mono font-light dark:text-white tracking-tighter">{format(incomes.reduce((s, tr) => s + tr.total, 0))}</p>
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">{t.expense}</span>
            <p className="text-3xl font-mono font-light dark:text-white tracking-tighter">{format(expenses.reduce((s, tr) => s + tr.total, 0))}</p>
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">{t.cashFlow}</span>
            <p className="text-3xl font-mono font-light dark:text-white tracking-tighter">{format(metrics.cashFlow)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className="font-bold dark:text-white mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-500" />
            {t.recentTrend}
          </h4>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[{n: t.income, v: incomes.reduce((s,tr) => s+tr.total,0)}, {n: t.expense, v: expenses.reduce((s,tr) => s+tr.total,0)}]}>
                  <XAxis dataKey="n" hide />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="v" radius={[10, 10, 0, 0]}>
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Bar>
                </BarChart>
             </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-slate-900 dark:bg-blue-600 rounded-[2.5rem] p-10 text-white shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-widest opacity-40">{t.financialHealth}</h4>
            <p className="text-lg font-light leading-relaxed">
              {metrics.cashFlow > 0 
                ? (language === 'es' ? "Tu flujo de caja es positivo. Estás generando excedentes que pueden destinarse a inversión o ahorro." : "Your cash flow is positive. You are generating surpluses that can be used for investment or savings.")
                : (language === 'es' ? "Estás gastando más de lo que ingresas, revisa tus gastos variables." : "You are spending more than you earn, review your variable expenses.")
              }
            </p>
          </div>
          <div className="flex items-center gap-2 mt-8 text-xs font-bold uppercase tracking-widest bg-white/10 w-fit px-4 py-2 rounded-full">
            <Info size={14} />
            {t.realTimeMetric}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BalanceDetail({ metrics, currency, language }: { metrics: FinancialMetrics, currency: Currency, language: Language }) {
  const t = translations[language];
  const format = (v: number) => currency === 'CLP' ? `$${v.toLocaleString()}` : `u$d ${v.toFixed(2)}`;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-8">{t.balanceTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="p-8 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t.totalAssets}</span>
              <p className="text-5xl font-mono font-light dark:text-white tracking-tighter">{format(metrics.capital.total)}</p>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed px-2">
              {t.balanceDesc}
            </p>
          </div>

          <div className="space-y-4">
             {[
               { label: t.savingsLabel, value: metrics.capital.savings, color: 'bg-blue-500' },
               { label: t.investmentsLabel, value: metrics.capital.investments, color: 'bg-emerald-500' },
               { label: t.cashLabel, value: metrics.capital.cash, color: 'bg-slate-400' }
             ].map(asset => (
               <div key={asset.label} className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-50 dark:border-slate-700 shadow-sm flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   <div className={`w-3 h-3 rounded-full ${asset.color}`} />
                   <span className="text-sm font-bold dark:text-white">{asset.label}</span>
                 </div>
                 <span className="font-mono text-sm dark:text-white font-bold">{format(asset.value)}</span>
               </div>
             ))}
          </div>
        </div>
      </div>

      <div className="p-8 bg-blue-600 rounded-[2.5rem] text-white flex items-center gap-6 shadow-xl">
        <div className="p-4 bg-white/10 rounded-2xl">
          <Landmark size={24} />
        </div>
        <div>
          <h5 className="font-bold uppercase tracking-widest text-xs opacity-60 mb-1">{t.assetStrength}</h5>
          <p className="text-sm font-light">
            {metrics.capital.total > 0 
              ? (language === 'es' ? "Tu patrimonio total te otorga seguridad financiera." : "Your total assets provide financial security.")
              : (language === 'es' ? "Comienza a construir tu base de activos para mayor estabilidad." : "Start building your asset base for greater stability.")
            }
          </p>
        </div>
      </div>
    </div>
  );
}

export function SavingsDetail({ metrics, currency, language, onUpdate }: { metrics: FinancialMetrics, currency: Currency, language: Language, onUpdate?: (val: Partial<FinancialMetrics>) => void }) {
  const t = translations[language];
  const format = (v: number) => currency === 'CLP' ? `$${v.toLocaleString()}` : `u$d ${v.toFixed(2)}`;
  const progress = (metrics.savingsCushion.current / metrics.savingsCushion.goal) * 100;

  const [isEditing, setIsEditing] = React.useState<'current' | 'goal' | null>(null);
  const [tempVal, setTempVal] = React.useState('');

  // Currency Conversion Feature States
  const [usdRate, setUsdRate] = React.useState<number>(932); // default requested rate of 932 CLP
  const [isManualRate, setIsManualRate] = React.useState<boolean>(false);
  const [manualRateInput, setManualRateInput] = React.useState<string>('932');
  const [usdInput, setUsdInput] = React.useState<string>('100');
  const [isFetchingRate, setIsFetchingRate] = React.useState<boolean>(false);

  React.useEffect(() => {
    const fetchRate = async () => {
      if (isManualRate) return;
      setIsFetchingRate(true);
      try {
        const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await res.json();
        if (data && data.rates && data.rates.CLP) {
          setUsdRate(data.rates.CLP);
          setManualRateInput(data.rates.CLP.toFixed(0));
        }
      } catch (err) {
        console.error('Error fetching rate in savings:', err);
      } finally {
        setIsFetchingRate(false);
      }
    };
    fetchRate();
  }, [isManualRate]);

  const currentRateToUse = isManualRate ? (Number(manualRateInput) || 932) : usdRate;
  const convertedCLP = (Number(usdInput) || 0) * currentRateToUse;

  const startEdit = (type: 'current' | 'goal', val: number) => {
    setIsEditing(type);
    setTempVal(val.toString());
  };

  const handleSave = () => {
    if (!onUpdate) return;
    const val = Number(tempVal);
    if (isEditing === 'current') {
      onUpdate({ capital: { ...metrics.capital, savings: val } });
    } else {
      onUpdate({ savingsCushion: { ...metrics.savingsCushion, goal: val } });
    }
    setIsEditing(null);
  };

  const handleRegisterUSD = () => {
    if (!onUpdate) return;
    const finalCLPVal = Math.round(convertedCLP);
    onUpdate({ capital: { ...metrics.capital, savings: finalCLPVal } });
    alert(
      language === 'es'
        ? `Se ha registrado exitosamente u$d ${Number(usdInput).toFixed(2)} USD (equivalente a $${finalCLPVal.toLocaleString()} CLP con tasa de 1 USD = ${currentRateToUse} CLP) como saldo total en tu Colchón de Ahorros.`
        : `Successfully registered u$d ${Number(usdInput).toFixed(2)} USD (equivalent to $${finalCLPVal.toLocaleString()} CLP with rate of 1 USD = ${currentRateToUse} CLP) as the total balance of your Savings Cushion.`
    );
  };

  const handleAddUSDToCushion = () => {
    if (!onUpdate) return;
    const finalCLPVal = Math.round(convertedCLP);
    const updatedSavings = metrics.savingsCushion.current + finalCLPVal;
    onUpdate({ capital: { ...metrics.capital, savings: updatedSavings } });
    alert(
      language === 'es'
        ? `Se han sumado u$d ${Number(usdInput).toFixed(2)} USD (+$${finalCLPVal.toLocaleString()} CLP) a tu ahorro actual. Nuevo saldo: $${updatedSavings.toLocaleString()} CLP.`
        : `Added u$d ${Number(usdInput).toFixed(2)} USD (+$${finalCLPVal.toLocaleString()} CLP) to your current savings. New balance: $${updatedSavings.toLocaleString()} CLP.`
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Card: Circular Progress & Totals */}
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 md:p-10 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-8 text-center">{t.savingsStatus}</h3>
            <div className="relative w-48 h-48 mx-auto mb-8">
               <svg className="w-full h-full transform -rotate-90">
                 <circle cx="96" cy="96" r="84" stroke="currentColor" strokeWidth="16" fill="transparent" className="text-slate-100 dark:text-slate-800" />
                 <circle cx="96" cy="96" r="84" stroke="currentColor" strokeWidth="16" fill="transparent" strokeDasharray={527} strokeDashoffset={527 - (527 * Math.min(100, progress)) / 100} className="text-blue-500 transition-all duration-1000" />
               </svg>
               <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-4xl font-black dark:text-white leading-none tabular-nums">{Math.round(progress)}%</span>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5">{t.reached}</span>
               </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-6 pt-8 border-t border-slate-50 dark:border-slate-800">
             <div className="group relative">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t.currentSavings}</span>
               <p className="text-xl font-mono font-bold dark:text-white leading-none">{format(metrics.savingsCushion.current)}</p>
               
               {/* CLP & USD Dual view as requested by point 3 */}
               <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
                 {currency === 'CLP' 
                   ? `u$d ${(metrics.savingsCushion.current / currentRateToUse).toFixed(2)} USD` 
                   : `$${(metrics.savingsCushion.current * currentRateToUse).toLocaleString()} CLP`}
               </span>
               
               <button onClick={() => startEdit('current', metrics.savingsCushion.current)} className="absolute -top-1 -right-4 p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-300 hover:text-blue-500 transition-all opacity-0 group-hover:opacity-100">
                 <Edit2 size={13} />
               </button>
             </div>
             <div className="group relative">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t.savingsGoal}</span>
               <p className="text-xl font-mono font-bold dark:text-white leading-none">{format(metrics.savingsCushion.goal)}</p>
               
               {/* CLP & USD Goal Dual view */}
               <span className="text-[11px] text-slate-400 font-semibold block mt-1">
                 {currency === 'CLP' 
                   ? `u$d ${(metrics.savingsCushion.goal / currentRateToUse).toFixed(2)} USD` 
                   : `$${(metrics.savingsCushion.goal * currentRateToUse).toLocaleString()} CLP`}
               </span>
               
               <button onClick={() => startEdit('goal', metrics.savingsCushion.goal)} className="absolute -top-1 -right-4 p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-300 hover:text-blue-500 transition-all opacity-0 group-hover:opacity-100">
                 <Edit2 size={13} />
               </button>
             </div>
          </div>
        </div>

        {/* Right Card: New Interactive USD Currency Converter and register Tool */}
        <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-slate-900 dark:to-indigo-950/10 rounded-[2.5rem] p-8 md:p-10 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <Coins size={16} />
                {language === 'es' ? 'CONVERTIDOR Y REGISTRO EN USD' : 'USD CONVERTER & LOGGER'}
              </h3>
              <span className="bg-indigo-100/60 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider">
                GLOW UP MONEY
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              {language === 'es' 
                ? 'Registra tus ahorros en dólares (USD) y guárdalos automáticamente convertidos a Pesos Chilenos (CLP) según el tipo de cambio elegido.' 
                : 'Log savings directly in Dollars (USD) and automatically store them converted to Chilean Pesos (CLP) using your preferred exchange rate.'}
            </p>

            {/* Step 1: Input USD Amount */}
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                  {language === 'es' ? '1. Monto a Registrar (USD)' : '1. Amount to Log (USD)'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <DollarSign size={16} className="text-indigo-500 font-bold" />
                  </div>
                  <input
                    type="number"
                    value={usdInput}
                    onChange={e => setUsdInput(e.target.value)}
                    className="w-full pl-10 pr-16 py-3.5 bg-white dark:bg-slate-800 dark:text-white rounded-2xl border border-slate-200 dark:border-slate-700 outline-none font-bold text-lg focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="100"
                    min="0"
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-xs font-black text-slate-400 uppercase tracking-widest">
                    USD
                  </div>
                </div>
              </div>

              {/* Step 2: Rate configuration (Flexibility requirement 4) */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {language === 'es' ? '2. Tipo de Cambio (USD ⇄ CLP)' : '2. Exchange Rate (USD ⇄ CLP)'}
                  </label>
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[9px] font-bold">
                    <button 
                      onClick={() => setIsManualRate(false)}
                      className={`px-2 py-1 rounded-md transition-all ${!isManualRate ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-xs font-bold' : 'text-slate-400 hover:text-slate-600 font-bold'}`}
                    >
                      {language === 'es' ? 'API En vivo' : 'Live API'}
                    </button>
                    <button 
                      onClick={() => setIsManualRate(true)}
                      className={`px-2 py-1 rounded-md transition-all ${isManualRate ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-xs font-bold' : 'text-slate-400 hover:text-slate-600 font-bold'}`}
                    >
                      {language === 'es' ? 'Fijo/Manual' : 'Fixed/Manual'}
                    </button>
                  </div>
                </div>

                {isManualRate ? (
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[11px] font-black text-slate-400">
                      1 USD =
                    </div>
                    <input
                      type="number"
                      value={manualRateInput}
                      onChange={e => setManualRateInput(e.target.value)}
                      className="w-full pl-16 pr-12 py-3 bg-white dark:bg-slate-800 dark:text-white rounded-2xl border border-slate-200 dark:border-slate-700 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500/20"
                      placeholder="932"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-xs font-black text-slate-400">
                      CLP
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-150 dark:border-slate-700 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-bold dark:text-slate-200">
                        1 USD = <span className="text-indigo-600 dark:text-indigo-400 font-mono text-sm font-black">{usdRate.toFixed(2)}</span> CLP
                      </span>
                    </div>
                    <button 
                      onClick={() => {
                        setIsManualRate(true);
                        setTimeout(() => setIsManualRate(false), 50);
                      }}
                      disabled={isFetchingRate}
                      className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg text-slate-400 hover:text-indigo-600 transition-all"
                    >
                      <RefreshCw size={12} className={isFetchingRate ? 'animate-spin text-indigo-500' : ''} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Readout section (Point 3) */}
            <div className="mt-6 p-4 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-2xl border border-indigo-500/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-[9px] font-black text-indigo-600/70 dark:text-indigo-400/80 uppercase tracking-widest block">
                  {language === 'es' ? 'EQUIVALENTE ESTIMADO EN CLP' : 'ESTIMATED CLP EQUIVALENT'}
                </span>
                <span className="text-lg font-black text-indigo-700 dark:text-indigo-300 font-mono">
                  ${Math.round(convertedCLP).toLocaleString()} CLP
                </span>
              </div>
              <div className="text-right text-[10px] text-slate-400 font-bold">
                u$d {Number(usdInput || 0).toFixed(2)} USD
                <br />
                {language === 'es' ? 'Tasa aplicada: ' : 'Rate: '} 1 u$d = {currentRateToUse} CLP
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleAddUSDToCushion}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs tracking-widest uppercase transition-all shadow-md shadow-indigo-600/10 hover:shadow-lg hover:shadow-indigo-600/25 active:scale-98"
            >
              {language === 'es' ? 'Sumar al Ahorro' : 'Add to Savings'}
            </button>
            <button
              onClick={handleRegisterUSD}
              className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-black text-xs tracking-widest uppercase transition-all shadow-sm active:scale-98"
            >
              {language === 'es' ? 'Establecer Saldo' : 'Set Balance'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-[2.5rem] p-8 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-widest opacity-40 mb-6">{t.aiRecommendation}</h4>
        <p className="text-lg font-light leading-relaxed">
          {progress < 50 
            ? (language === 'es' ? "Tu colchón de seguridad está en una zona vulnerable. Prioriza completar al menos 3 meses de tus gastos fijos." : "Your safety cushion is in a vulnerable zone. Prioritize completing at least 3 months of your fixed expenses.")
            : (language === 'es' ? "Vas por buen camino. Una vez alcances el 100%, considera mover el excedente a instrumentos de inversión de mayor riesgo/retorno." : "You're on the right track. Once you reach 100%, consider moving the surplus to higher risk/return investment instruments.")
          }
        </p>
      </div>

      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] p-10 space-y-6">
              <h3 className="font-black dark:text-white uppercase tracking-widest text-xs text-slate-400">{isEditing === 'current' ? t.editSavings : t.editGoal}</h3>
              <input type="number" value={tempVal} onChange={e => setTempVal(e.target.value)} className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold" autoFocus />
              <div className="flex gap-2">
                <button onClick={() => setIsEditing(null)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.cancel}</button>
                <button onClick={handleSave} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs tracking-widest uppercase">{t.save}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AnalysisDetail({ transactions, currency, type }: { transactions: Transaction[], currency: Currency, type: 'income' | 'expense' }) {
  const filtered = transactions.filter(tr => tr.type === type);
  const fixed = filtered.filter(tr => tr.nature === 'fixed');
  const variable = filtered.filter(tr => tr.nature === 'variable');
  
  const sum = (items: Transaction[]) => items.reduce((s, tr) => s + tr.total, 0);
  const format = (v: number) => currency === 'CLP' ? `$${v.toLocaleString()}` : `u$d ${v.toFixed(2)}`;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-4 ${type === 'income' ? 'text-emerald-500' : 'text-red-500'}`}>
            {type === 'income' ? 'Ingresos Fijos' : 'Gastos Fijos'}
          </h4>
          <p className="text-4xl font-mono font-bold dark:text-white tracking-tighter">{format(sum(fixed))}</p>
          <div className="mt-8 space-y-3">
             {fixed.length > 0 ? fixed.map(tr => (
               <div key={tr.id} className="flex justify-between items-center text-sm py-4 border-b border-slate-50 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl transition-all">
                 <div className="flex flex-col">
                   <span className="font-bold dark:text-white">{tr.merchantName}</span>
                   <span className="text-[10px] text-slate-400 uppercase">{new Date(tr.date).toLocaleDateString()}</span>
                 </div>
                 <span className="font-mono font-bold dark:text-white">{format(tr.total)}</span>
               </div>
             )) : <p className="text-xs text-slate-400 italic">No hay registros fijos registrados.</p>}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-4 ${type === 'income' ? 'text-blue-500' : 'text-orange-500'}`}>
            {type === 'income' ? 'Ingresos Variables' : 'Gastos Variables'}
          </h4>
          <p className="text-4xl font-mono font-bold dark:text-white tracking-tighter">{format(sum(variable))}</p>
          <div className="mt-8 space-y-3">
             {variable.length > 0 ? variable.map(tr => (
               <div key={tr.id} className="flex justify-between items-center text-sm py-4 border-b border-slate-50 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl transition-all">
                 <div className="flex flex-col">
                   <span className="font-bold dark:text-white">{tr.merchantName}</span>
                   <span className="text-[10px] text-slate-400 uppercase">{new Date(tr.date).toLocaleDateString()}</span>
                 </div>
                 <span className="font-mono font-bold dark:text-white">{format(tr.total)}</span>
               </div>
             )) : <p className="text-xs text-slate-400 italic">No hay registros variables registrados.</p>}
          </div>
        </div>
      </div>
      
      <div className="bg-slate-100 dark:bg-slate-800/50 p-8 rounded-[2.5rem] flex items-center gap-6">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
          <TrendingUp className={type === 'income' ? 'text-emerald-500' : 'text-blue-500'} />
        </div>
        <div>
          <h5 className="font-bold dark:text-white uppercase tracking-tight text-sm">Resumen Operativo</h5>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tus {type === 'income' ? 'ingresos' : 'gastos'} fijos representan el {Math.round((sum(fixed) / (sum(fixed) + sum(variable)) || 0) * 100)}% del total. 
            {type === 'expense' && sum(fixed) > sum(variable) ? " Cuidado con el exceso de costos fijos, reducen tu maniobrabilidad financiera." : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

const Edit2 = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
);

