import React, { useState, useRef, useMemo } from 'react';
import { 
  Upload, 
  Camera, 
  FileText, 
  ScanLine,
  PlusCircle,
  Hash,
  ShoppingBag,
  DollarSign,
  AlertCircle,
  FileCheck
} from 'lucide-react';
import { ExtractionResult, Transaction, Currency, TransactionNature, UserSettings, Language } from '../types';
import { extractFinancialData, extractBatchFromText } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { translations } from '../lib/i18n';

interface DataProcessorProps {
  onResult: () => void;
  preferredCurrency: Currency;
  customApiKey?: string;
  categories: UserSettings['customCategories'];
  language: Language;
}

export default function DataProcessor({ onResult, preferredCurrency, customApiKey, categories, language }: DataProcessorProps) {
  const t = translations[language];
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'upload' | 'text' | 'manual'>('upload');
  const [textInput, setTextInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to extract top level categories
  const topLevelCategories = useMemo(() => {
    return categories.map(c => ({ name: c.name, id: c.id, type: c.type, children: c.children || [] }));
  }, [categories]);

  // Manual Form State
  const [manualForm, setManualForm] = useState({
    date: new Date().toISOString().split('T')[0],
    merchant: '',
    total: '',
    category: topLevelCategories[0]?.name || 'Otro',
    subCategory: '',
    nature: 'variable' as TransactionNature,
    type: 'expense' as 'income' | 'expense',
    status: 'paid' as 'paid' | 'pending',
    paymentDate: '',
    reminder: false
  });

  const availableSubCategories = useMemo(() => {
    const selectedCat = topLevelCategories.find(c => c.name === manualForm.category);
    return selectedCat?.children || [];
  }, [manualForm.category, topLevelCategories]);

  const saveTransactions = async (results: (ExtractionResult | Partial<Transaction>)[]) => {
    const user = auth.currentUser;
    if (!user) return;

    const path = `users/${user.uid}/transactions`;
    const batch = writeBatch(db);
    
    try {
      results.forEach(res => {
        const transRef = doc(collection(db, path));
        const transaction: any = {
          ...res,
          id: transRef.id,
          userId: user.uid,
          currency: preferredCurrency,
          nature: (res as any).nature || 'variable',
          type: (res as any).type || 'expense',
          status: (res as any).status || 'paid',
          paymentDate: (res as any).paymentDate || '',
          reminder: (res as any).reminder || false,
          source: (res as any).source || 'ocr',
          date: res.date || new Date().toISOString(),
          merchantName: res.merchantName || 'Manual Entry',
          total: Number(res.total) || 0,
          category: res.category || 'Otro',
          subCategory: res.subCategory || '',
          items: res.items || [],
          tax: res.tax || 0,
          createdAt: serverTimestamp()
        };
        batch.set(transRef, transaction);
      });
      
      await batch.commit();
      onResult();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setProcessing(true);
    setError(null);

    try {
      const processFile = async (file: File) => {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => resolve(event.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const result = await extractFinancialData(base64, file.type, customApiKey);
        return { ...result, status: 'paid' };
      };

      // Parallelize all file extractions
      const extractionResults = await Promise.all(files.map(processFile));
      await saveTransactions(extractionResults);
    } catch (err) {
      console.error(err);
      setError(language === 'es' ? "Error al procesar archivos con Inteligencia Artificial." : "Error processing files with AI.");
    } finally {
      setProcessing(false);
    }
  };


  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    await saveTransactions([{
      date: manualForm.date,
      merchantName: manualForm.merchant,
      total: Number(manualForm.total),
      category: manualForm.category,
      subCategory: manualForm.subCategory,
      type: manualForm.type,
      nature: manualForm.nature,
      status: manualForm.status,
      paymentDate: manualForm.paymentDate,
      reminder: manualForm.reminder,
      source: 'manual'
    }]);
    setProcessing(false);
  };

  const handleTextProcess = async () => {
    if (!textInput.trim()) return;
    setProcessing(true);
    setError(null);
    try {
      const results = await extractBatchFromText(textInput, customApiKey);
      await saveTransactions(results);
    } catch (err) {
      console.error(err);
      setError(language === 'es' ? "No se pudieron extraer datos del texto." : "Could not extract data from text.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black tracking-tight dark:text-white uppercase italic">{t.processIA}</h2>
        <p className="text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest">{language === 'es' ? 'Usa el poder de la IA para automatizar tu gestión' : 'Use AI power to automate your management'}</p>
      </div>

      <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl w-fit mx-auto border border-slate-200 dark:border-slate-700">
        <ModeTab active={mode === 'upload'} onClick={() => setMode('upload')} label={language === 'es' ? "Documentos" : "Documents"} />
        <ModeTab active={mode === 'text'} onClick={() => setMode('text')} label={language === 'es' ? "Texto" : "Text"} />
        <ModeTab active={mode === 'manual'} onClick={() => setMode('manual')} label={language === 'es' ? 'Manual' : 'Manual'} />
      </div>

      <div className="relative">
        <AnimatePresence mode="wait">
          {processing ? (
            <motion.div 
              key="processing"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
              className="bg-white dark:bg-slate-900 rounded-[3rem] p-16 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-6"
            >
              <div className="relative">
                <div className="w-24 h-24 border-4 border-slate-100 dark:border-slate-800 rounded-full"></div>
                <motion.div 
                  className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent"
                  animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <ScanLine className="text-blue-500 animate-pulse" size={32} />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold dark:text-white uppercase italic tracking-tighter">Glow Up Intelligence</h3>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{language === 'es' ? 'Motor v.3.0.0 procesando...' : 'Engine v.3.0.0 processing...'}</p>
              </div>
            </motion.div>
          ) : mode === 'upload' ? (
            <motion.div 
              key="upload" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-900 rounded-[3rem] p-12 shadow-xl border border-slate-100 dark:border-slate-800 text-center space-y-8"
            >
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-44 h-44 bg-slate-50 dark:bg-slate-800 rounded-[3.5rem] mx-auto flex items-center justify-center text-slate-900 dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-all group border-2 border-dashed border-slate-200 dark:border-slate-700 shadow-inner"
              >
                <div className="flex flex-col items-center gap-3">
                  <Upload size={56} className="group-hover:-translate-y-2 transition-transform duration-300 text-blue-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{language === 'es' ? 'Subir Archivos' : 'Upload Files'}</span>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-2xl font-black italic dark:text-white uppercase tracking-tighter">{language === 'es' ? 'Selección Inteligente' : 'Smart Selection'}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto font-medium">{language === 'es' ? 'Recupera datos de fotos o PDFs automáticamente.' : 'Auto-recover data from photos or PDFs.'}</p>
              </div>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,.pdf" multiple />
              <div className="flex justify-center gap-10">
                <ProcessorIcon icon={<Camera size={32} />} label={language === 'es' ? "Cámara" : "Camera"} color="bg-blue-50 text-blue-600 dark:bg-blue-900/20" />
                <ProcessorIcon icon={<FileCheck size={32} />} label="DOCS" color="bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20" />
              </div>
            </motion.div>
          ) : mode === 'text' ? (
            <motion.div 
              key="text" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 shadow-xl border border-slate-100 dark:border-slate-800 space-y-6"
            >
              <textarea 
                className="w-full h-80 p-8 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-[2rem] text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none border border-slate-100 dark:border-slate-700 shadow-inner"
                placeholder={language === 'es' ? "Pega aquí cualquier texto con datos financieros..." : "Paste any text with financial data here..."}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
              />
              <button 
                onClick={handleTextProcess}
                disabled={!textInput.trim()}
                className="w-full py-6 bg-slate-900 dark:bg-blue-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-30 shadow-xl"
              >
                {language === 'es' ? 'Procesar con IA' : 'Process with AI'}
              </button>
            </motion.div>
          ) : (
            <motion.div 
               key="manual" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
               className="bg-white dark:bg-slate-900 rounded-[3rem] p-6 md:p-10 shadow-xl border border-slate-100 dark:border-slate-800"
            >
              <form onSubmit={handleManualSubmit} className="space-y-8">
                {/* Section 1: Main Data */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <FormInput label={t.date} type="date" value={manualForm.date} onChange={v => setManualForm({...manualForm, date: v})} />
                    <FormInput label={`${t.amount} (${preferredCurrency})`} type="number" value={manualForm.total} onChange={v => setManualForm({...manualForm, total: v})} />
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t.subCategory}</label>
                      <select 
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm disabled:opacity-50"
                        value={manualForm.subCategory}
                        onChange={e => setManualForm({...manualForm, subCategory: e.target.value})}
                        disabled={availableSubCategories.length === 0}
                      >
                        <option value="">{language === 'es' ? 'Seleccionar subcategoría' : 'Select subcategory'}</option>
                        {availableSubCategories.map(sc => <option key={sc.id} value={sc.name}>{sc.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <FormInput label={t.merchant} placeholder={language === 'es' ? "Concepto" : "Concept"} value={manualForm.merchant} onChange={v => setManualForm({...manualForm, merchant: v})} />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormInput label={t.paymentDate} type="date" value={manualForm.paymentDate} onChange={v => setManualForm({...manualForm, paymentDate: v})} />
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t.reminder}</label>
                        <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 h-[58px]">
                          <button 
                            type="button"
                            onClick={() => setManualForm({...manualForm, reminder: !manualForm.reminder})}
                            className={`w-12 h-6 rounded-full transition-all relative ${manualForm.reminder ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                          >
                            <motion.div 
                              animate={{ x: manualForm.reminder ? 24 : 4 }}
                              className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t.category}</label>
                      <select 
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
                        value={manualForm.category}
                        onChange={e => {
                          const selected = topLevelCategories.find(c => c.name === e.target.value);
                          setManualForm({
                            ...manualForm, 
                            category: e.target.value, 
                            subCategory: '', 
                            type: selected?.type || manualForm.type
                          });
                        }}
                      >
                        {topLevelCategories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        <option value="Otro">{language === 'es' ? 'Otro' : 'Other'}</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Toggle States */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{language === 'es' ? 'Tipo' : 'Type'}</label>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                      <button type="button" onClick={() => setManualForm({...manualForm, type: 'expense'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.type === 'expense' ? 'bg-white dark:bg-slate-700 shadow-sm text-red-500' : 'text-slate-400'}`}>{t.expense}</button>
                      <button type="button" onClick={() => setManualForm({...manualForm, type: 'income'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.type === 'income' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-500' : 'text-slate-400'}`}>{t.income}</button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{t.fixed}/{t.variable}</label>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                      <button type="button" onClick={() => setManualForm({...manualForm, nature: 'fixed'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.nature === 'fixed' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-slate-400'}`}>{t.fixed}</button>
                      <button type="button" onClick={() => setManualForm({...manualForm, nature: 'variable'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.nature === 'variable' ? 'bg-white dark:bg-slate-700 shadow-sm text-orange-500' : 'text-slate-400'}`}>{t.variable}</button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{language === 'es' ? 'Estado' : 'Status'}</label>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                      <button type="button" onClick={() => setManualForm({...manualForm, status: 'paid'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.status === 'paid' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-500' : 'text-slate-400'}`}>{t.paid}</button>
                      <button type="button" onClick={() => setManualForm({...manualForm, status: 'pending'})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${manualForm.status === 'pending' ? 'bg-white dark:bg-slate-700 shadow-sm text-amber-500' : 'text-slate-400'}`}>{t.pending}</button>
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={!manualForm.merchant || !manualForm.total}
                  className="w-full py-7 bg-slate-900 dark:bg-blue-600 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-30 flex items-center justify-center gap-3 shadow-2xl shadow-blue-500/20"
                >
                  <PlusCircle size={20} />
                  {language === 'es' ? 'Añadir Registro' : 'Add Record'}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <motion.div initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-6 rounded-[2rem] flex items-center gap-4 border border-red-100 dark:border-red-900/30 animate-shake">
          <AlertCircle size={24} />
          <span className="text-xs font-black uppercase tracking-widest">{error}</span>
        </motion.div>
      )}
    </div>
  );
}


function ModeTab({ active, onClick, label }: any) {
  return (
    <button onClick={onClick} className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${active ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-400 hover:text-slate-600'}`}>
      {label}
    </button>
  );
}

function ProcessorIcon({ icon, label, color }: any) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`p-4 rounded-3xl ${color} transition-transform hover:scale-110 cursor-pointer`}>{icon}</div>
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</span>
    </div>
  );
}

function FormInput({ label, type = 'text', placeholder, value, onChange }: any) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-4">{label}</label>
      <input 
        type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}
        className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 transition-all font-mono text-sm"
      />
    </div>
  );
}
