import { UserSettings } from './types';

export const DEFAULT_CATEGORIES: UserSettings['customCategories'] = [
  { 
    id: '1', 
    name: 'Tecnología', 
    type: 'expense', 
    children: [
      { id: '1-1', name: 'Software', type: 'expense', children: [] },
      { id: '1-2', name: 'Hardware', type: 'expense', children: [] }
    ] 
  },
  { 
    id: '2', 
    name: 'Componentes para reparar teléfonos', 
    type: 'expense', 
    children: [
      { id: '2-1', name: 'Pantallas', type: 'expense', children: [] },
      { id: '2-2', name: 'Flex', type: 'expense', children: [] },
      { id: '2-3', name: 'IC', type: 'expense', children: [] }
    ] 
  },
  { id: '3', name: 'Ropa', type: 'expense', children: [] },
  { id: '4', name: 'Comida', type: 'expense', children: [] },
  { id: '5', name: 'Pasajes', type: 'expense', children: [] },
  { id: '6', name: 'Entretenimiento', type: 'expense', children: [] },
  { id: '7', name: 'Suscripciones', type: 'expense', children: [] },
  { id: '8', name: 'Recreación', type: 'expense', children: [] },
  { id: '9', name: 'Gym', type: 'expense', children: [] },
  { id: '10', name: 'Ayuda', type: 'expense', children: [] },
  { id: '11', name: 'Ingresos Taller', type: 'income', children: [] },
  { id: '12', name: 'Ventas Repuestos', type: 'income', children: [] }
];
