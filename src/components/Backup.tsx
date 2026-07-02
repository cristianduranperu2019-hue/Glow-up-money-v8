import React, { useState } from 'react';
import { Download, Upload, FileJson, FileSpreadsheet, ShieldCheck, Key, Save } from 'lucide-react';
import { Transaction, Currency, Language } from '../types';
import * as XLSX from 'xlsx';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { translations } from '../lib/i18n';

interface BackupProps {
  transactions: Transaction[];
  onImportSuccess: () => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  language: Language;
}

export default function Backup({ transactions, onImportSuccess, apiKey, onApiKeyChange, language }: BackupProps) {
  const t = translations[language];
  const [localKey, setLocalKey] = useState(apiKey);

  const saveApiKey = () => {
    onApiKeyChange(localKey);
    alert(language === 'es' ? "API Key configurada correctamente." : "API Key set successfully.");
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(transactions.map(tr => ({
      [language === 'es' ? 'Fecha' : 'Date']: tr.date,
      [language === 'es' ? 'Comercio' : 'Merchant']: tr.merchantName,
      [language === 'es' ? 'Monto' : 'Amount']: tr.total,
      [language === 'es' ? 'Moneda' : 'Currency']: tr.currency,
      [language === 'es' ? 'Categoría' : 'Category']: tr.category,
      [language === 'es' ? 'Subcategoría' : 'Subcategory']: tr.subCategory || '',
      [language === 'es' ? 'Tipo' : 'Type']: tr.type === 'income' ? (language === 'es' ? 'Ingreso' : 'Income') : (language === 'es' ? 'Gasto' : 'Expense'),
      [language === 'es' ? 'Naturaleza' : 'Nature']: tr.nature === 'fixed' ? (language === 'es' ? 'Fijo' : 'Fixed') : (language === 'es' ? 'Variable' : 'Variable'),
      [language === 'es' ? 'Estado' : 'Status']: (tr as any).status === 'paid' ? (language === 'es' ? 'Pagado' : 'Paid') : (language === 'es' ? 'Pendiente' : 'Pending'),
      [language === 'es' ? 'Fuente' : 'Source']: tr.source
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, language === 'es' ? "Transacciones" : "Transactions");
    XLSX.writeFile(wb, `GlowUpMoney_Backup_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as any[];

        const user = auth.currentUser;
        const path = `users/${user!.uid}/transactions`;

        for (const row of json) {
          const date = row.Fecha || row.Date || new Date().toISOString();
          const merchant = row.Comercio || row.Merchant || 'Imported';
          const total = row.Monto || row.Amount || row.Total || 0;
          const currencyVal = row.Moneda || row.Currency || 'CLP';
          const category = row.Categoría || row.Category || 'Other';
          const subCategory = row.Subcategoría || row.Subcategory || '';
          
          const typeStr = (String(row.Tipo || row.Type || '')).toLowerCase();
          const natureStr = (String(row.Naturaleza || row.Nature || '')).toLowerCase();
          const statusStr = (String(row.Estado || row.Status || '')).toLowerCase();

          const transaction: Omit<Transaction, 'id'> = {
            userId: user!.uid,
            date: date,
            merchantName: merchant,
            total: Number(total),
            currency: (currencyVal as Currency) || 'CLP',
            category: category,
            subCategory: subCategory,
            type: (typeStr.includes('ingres') || typeStr.includes('income')) ? 'income' : 'expense',
            nature: (natureStr.includes('fijo') || natureStr.includes('fixed')) ? 'fixed' : 'variable',
            status: (statusStr.includes('pendien') || statusStr.includes('pendin')) ? 'pending' : 'paid',
            source: 'manual',
            items: [],
            tax: 0,
            createdAt: serverTimestamp()
          };
          await addDoc(collection(db, path), transaction);
        }
        onImportSuccess();
      } catch (err) {
        console.error("Error importing:", err);
        alert(language === 'es' ? "Error al importar el archivo. Revisa el formato." : "Error importing file. Check format.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black italic tracking-tighter dark:text-white uppercase">{t.backup}</h2>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {language === 'es' ? 'Resguarda tu soberanía financiera' : 'Secure your financial sovereignty'}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-600">
            <Key size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold dark:text-white italic tracking-tight">{language === 'es' ? 'Configuración de Inteligencia IA' : 'AI Intelligence Settings'}</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{language === 'es' ? 'Potencia tu cuenta con Google Gemini' : 'Power your account with Google Gemini'}</p>
          </div>
        </div>
        <div className="flex gap-4">
          <input 
            type="password"
            value={localKey}
            onChange={(e) => setLocalKey(e.target.value)}
            placeholder="GEMINI_API_KEY"
            className="flex-1 p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl outline-none border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-blue-600 transition-all font-mono text-sm shadow-inner"
          />
          <button 
            onClick={saveApiKey}
            className="px-8 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-all flex items-center gap-2 shadow-xl"
          >
            <Save size={16} />
            {t.save}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <BackupCard 
          title={language === 'es' ? "Exportar" : "Export"}
          description={language === 'es' ? "Descarga toda tu actividad en formato Excel estructurado." : "Download all your activity in structured Excel format."}
          icon={<Download className="text-blue-500" size={32} />}
          action={exportToExcel}
          buttonText={language === 'es' ? "Descargar Excel" : "Download Excel"}
        />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 flex flex-col justify-between gap-6 shadow-sm">
          <div className="space-y-4">
            <div className="w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center">
              <Upload className="text-emerald-500" size={32} />
            </div>
            <div>
              <h3 className="text-xl font-bold dark:text-white italic tracking-tight">{language === 'es' ? 'Importar' : 'Import'}</h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">{language === 'es' ? 'Carga tu respaldo previo' : 'Upload your previous backup'}</p>
            </div>
          </div>
          <label className="w-full py-5 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-[2rem] font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-all shadow-inner">
            <FileSpreadsheet size={18} />
            {language === 'es' ? 'Seleccionar Archivo' : 'Select File'}
            <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleImport} />
          </label>
        </div>
      </div>

      <div className="bg-blue-600 dark:bg-blue-900/40 rounded-[2.5rem] p-10 text-white flex items-center gap-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center shrink-0">
          <ShieldCheck size={40} className="text-white" />
        </div>
        <div>
          <h4 className="font-black uppercase tracking-widest text-xs mb-2">{language === 'es' ? 'Seguridad Glow Up' : 'Glow Up Security'}</h4>
          <p className="text-sm font-light leading-relaxed opacity-80">
            {language === 'es' 
              ? "Tus datos están blindados con cifrado militar en Google Cloud. Solo tú tienes control total sobre tus registros financieros y llaves de acceso." 
              : "Your data is shielded with military-grade encryption on Google Cloud. Only you have full control over your financial records and access keys."}
          </p>
        </div>
      </div>
    </div>
  );
}


function BackupCard({ title, description, icon, action, buttonText }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 flex flex-col justify-between gap-6 shadow-sm">
      <div className="space-y-4">
        <div className="w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center">
          {icon}
        </div>
        <div>
          <h3 className="text-xl font-bold dark:text-white">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{description}</p>
        </div>
      </div>
      <button 
        onClick={action}
        className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all font-sans"
      >
        <FileJson size={20} />
        {buttonText}
      </button>
    </div>
  );
}
