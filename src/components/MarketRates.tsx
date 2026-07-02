import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, RefreshCw, DollarSign, Activity, Zap } from 'lucide-react';

interface RatesData {
  usdClp: number;
  btcUsd: number;
  ethUsd: number;
  lastUpdate: string;
}

export function MarketRates({ language, t }: { language: 'es' | 'en', t: any }) {
  const [rates, setRates] = useState<RatesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchRates = async () => {
    setIsRefreshing(true);
    try {
      // Fetch USD to CLP
      const clpRes = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
      const clpData = await clpRes.json();
      
      // Fetch Crypto (BTC, ETH)
      const cryptoRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd');
      const cryptoData = await cryptoRes.json();

      setRates({
        usdClp: clpData.rates.CLP,
        btcUsd: cryptoData.bitcoin.usd,
        ethUsd: cryptoData.ethereum.usd,
        lastUpdate: new Date().toLocaleTimeString(language === 'es' ? 'es-CL' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      });
      setError(null);
    } catch (err) {
      console.error('Error fetching rates:', err);
      setError(language === 'es' ? 'Error al cargar datos' : 'Error loading data');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRates();
    const interval = setInterval(fetchRates, 60000); // 1 minute auto-refresh
    return () => clearInterval(interval);
  }, []);

  if (loading && !rates) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <RefreshCw className="animate-spin text-blue-500" size={32} />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">{t.rates.refreshing}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500 text-white rounded-2xl shadow-lg shadow-blue-500/20">
            <TrendingUp size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black dark:text-white uppercase tracking-tight">{t.market}</h1>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
              {t.rates.lastUpdate}: {rates?.lastUpdate}
            </p>
          </div>
        </div>

        <button 
          onClick={fetchRates}
          disabled={isRefreshing}
          className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95 disabled:opacity-50"
        >
          <RefreshCw size={20} className={isRefreshing ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* USD to CLP */}
        <RateCard 
          title={t.rates.usdClp}
          value={rates?.usdClp || 0}
          symbol="$"
          suffix="CLP"
          icon={<DollarSign className="text-emerald-500" />}
          color="emerald"
        />

        {/* BTC to USD */}
        <RateCard 
          title={t.rates.btcUsd}
          value={rates?.btcUsd || 0}
          symbol="US$"
          icon={<Activity className="text-orange-500" />}
          color="orange"
          isCrypto
        />

        {/* ETH to USD */}
        <RateCard 
          title={t.rates.ethUsd}
          value={rates?.ethUsd || 0}
          symbol="US$"
          icon={<Zap className="text-blue-500" />}
          color="blue"
          isCrypto
        />
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs font-bold text-center">
          {error}
        </div>
      )}
    </div>
  );
}

function RateCard({ title, value, symbol, suffix, icon, color, isCrypto }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 rounded-[2.5rem] shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all group overflow-hidden relative"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 bg-${color}-500/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-${color}-500/10 transition-colors`} />
      
      <div className="space-y-6 relative">
        <div className="flex items-center gap-3">
          <div className={`p-3 bg-${color}-500/10 rounded-2xl text-${color}-500`}>
            {icon}
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title}</span>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black dark:text-white tabular-nums">
              {symbol} {value.toLocaleString('es-CL', {
                minimumFractionDigits: isCrypto ? 2 : 2,
                maximumFractionDigits: isCrypto ? 2 : 2
              })}
            </span>
            {suffix && <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{suffix}</span>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
