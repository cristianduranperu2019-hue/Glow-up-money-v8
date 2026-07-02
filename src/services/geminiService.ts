import { GoogleGenAI, Type } from "@google/genai";
import { ExtractionResult } from "../types";

// Recommended model for speed and extraction in this environment
const MODEL_NAME = "gemini-3-flash-preview";

const EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    date: { type: Type.STRING, description: "Fecha YYYY-MM-DD" },
    taxId: { type: Type.STRING, description: "RUT/Tax ID" },
    merchantName: { type: Type.STRING, description: "Nombre comercio" },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          price: { type: Type.NUMBER }
        },
        required: ["description", "price"]
      }
    },
    tax: { type: Type.NUMBER },
    total: { type: Type.NUMBER },
    category: { 
      type: Type.STRING, 
      enum: ["Tecnología", "Componentes para reparar teléfonos", "Ropa", "Comida", "Pasajes", "Entretenimiento", "Suscripciones", "Recreación", "Gym", "Ayuda", "Ingresos Taller", "Ventas Repuestos", "Otro"],
    },
    subCategory: { type: Type.STRING, description: "Subcategoría específica (ej: 'Pantalla iPhone 11')" }
  },
  required: ["date", "merchantName", "total", "category", "subCategory"]
};

const SYSTEM_INSTRUCTION = `Eres Glow Up Intelligence. Extrae datos financieros con precisión absoluta.
Categorías permitidas: Tecnología, Componentes para reparar teléfonos, Ropa, Comida, Pasajes, Entretenimiento, Suscripciones, Recreación, Gym, Ayuda, Ingresos Taller, Ventas Repuestos, Otro.
Clasifica 'Ingresos Taller' para servicios técnicos y 'Ventas Repuestos' para venta de hardware.
Genera una subcategoría inteligente según el detalle.
Devuelve siempre JSON puro.`;

function getAiClient(customKey?: string) {
  const apiKey = customKey || process.env.GEMINI_API_KEY || '';
  if (!apiKey) throw new Error("Gemini API Key is missing");
  return new GoogleGenAI({ apiKey });
}

export async function extractFinancialData(fileData: string, mimeType: string, customKey?: string): Promise<ExtractionResult> {
  const ai = getAiClient(customKey);
  
  const base64Data = fileData.split(',')[1] || fileData;
  
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: "Extrae los datos de este documento conforme al esquema." }
        ]
      }
    ],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: EXTRACTION_SCHEMA
    }
  });

  const text = response.text;
  if (!text) throw new Error("No output from AI");
  
  return JSON.parse(text) as ExtractionResult;
}

export async function extractBatchFromText(content: string, customKey?: string): Promise<ExtractionResult[]> {
  const ai = getAiClient(customKey);

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Procesa esta lista de transacciones:\n${content}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: EXTRACTION_SCHEMA
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No output from AI");
  
  return JSON.parse(text) as ExtractionResult[];
}
