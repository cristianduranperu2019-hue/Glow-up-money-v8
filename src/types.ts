export enum Category {
  TECNOLOGIA = 'Tecnología',
  COMPONENTES_TELEFONO = 'Componentes para reparar teléfonos',
  ROPA = 'Ropa',
  COMIDA = 'Comida',
  PASAJES = 'Pasajes',
  ENTRETENIMIENTO = 'Entretenimiento',
  SUSCRIPCIONES = 'Suscripciones',
  RECREACION = 'Recreación',
  GYM = 'Gym',
  AYUDA = 'Ayuda',
  INGRESOS_TALLER = 'Ingresos Taller',
  VENTAS_REPUESTOS = 'Ventas Repuestos',
  OTRO = 'Otro'
}

export type Currency = 'CLP' | 'USD';
export type TransactionNature = 'fixed' | 'variable';
export type Language = 'es' | 'en';

export interface Transaction {
  id: string;
  userId: string;
  date: string;
  taxId?: string;
  merchantName: string;
  items: TransactionItem[];
  total: number;
  tax: number;
  category: string;
  subCategory?: string;
  type: 'income' | 'expense';
  nature: TransactionNature;
  currency: Currency;
  status: 'paid' | 'pending';
  paymentDate?: string;
  reminder?: boolean;
  source: 'upload' | 'manual' | 'ocr';
  rawContent?: string;
  createdAt: any;
}

export interface TransactionItem {
  description: string;
  quantity: number;
  price: number;
}

export interface FinancialMetrics {
  cashFlow: number;
  balance: number;
  savingsCushion: {
    current: number;
    goal: number;
  };
  capital: {
    savings: number;
    investments: number;
    cash: number;
    total: number;
  };
  monthlySavings: number;
}

export type ActiveTab = 'dashboard' | 'transactions' | 'process' | 'backup' | 'flow' | 'balance' | 'savings' | 'monthly-savings' | 'income-analysis' | 'expense-analysis' | 'categories-manager' | 'market';

export interface CategoryNode {
  id: string;
  name: string;
  type: 'income' | 'expense';
  children: CategoryNode[];
}

export interface UserSettings {
  preferredCurrency: Currency;
  isDarkMode: boolean;
  language: Language;
  manualMetrics: Partial<FinancialMetrics>;
  geminiApiKey?: string;
  customCategories: CategoryNode[];
}

export interface ExtractionResult {
  date: string;
  taxId?: string;
  merchantName: string;
  items: TransactionItem[];
  tax: number;
  total: number;
  category: string;
  subCategory: string;
}
