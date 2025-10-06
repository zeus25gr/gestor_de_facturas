import { GoogleGenAI, Type } from "@google/genai";
import { Invoice } from '../types.ts';

if (!process.env.API_KEY || process.env.API_KEY === "TU_API_KEY_AQUI") {
  throw new Error("La clave de API no está configurada. Por favor, edita el archivo 'env.js' y añade tu clave de API de Google Gemini.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const INVOICE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    proveedor: { type: Type.STRING, description: "El nombre de la empresa proveedora." },
    numeroFactura: { type: Type.STRING, description: "El número o identificador único de la factura." },
    fecha: { type: Type.STRING, description: "La fecha de emisión de la factura en formato YYYY-MM-DD." },
    importeTotal: { type: Type.NUMBER, description: "El monto total a pagar." },
    impuestos: { type: Type.NUMBER, description: "El total de impuestos (e.g., IVA). Si no se encuentra, debe ser 0." },
    moneda: { type: Type.STRING, description: "La moneda de la factura (ej. EUR, USD). Por defecto EUR si no se detecta." },
    conceptos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          descripcion: { type: Type.STRING },
          cantidad: { type: Type.NUMBER },
          precioUnitario: { type: Type.NUMBER },
          total: { type: Type.NUMBER },
        },
        required: ["descripcion", "total"]
      }
    }
  },
  required: ["proveedor", "numeroFactura", "fecha", "importeTotal"]
};

export const extractInvoiceData = async (base64Data: string, mimeType: string, pdfText?: string): Promise<any> => {
  try {
    const parts: any[] = [
        { text: "Analiza la siguiente imagen de una factura y extrae los datos estructurados en formato JSON. Si un campo no es visible, déjalo vacío o en cero. Asegúrate de que la fecha esté en formato YYYY-MM-DD." },
        { inlineData: { mimeType: mimeType, data: base64Data } }
    ];

    if (pdfText) {
        parts[0].text = "Analiza la siguiente factura. Te proporciono una imagen de la primera página y el texto completo extraído del PDF. Utiliza ambas fuentes para extraer los datos estructurados en formato JSON. Si un campo no es visible, déjalo vacío o en cero. Asegúrate de que la fecha esté en formato YYYY-MM-DD.";
        parts.push({ text: `Texto extraído del PDF:\n\n${pdfText}` });
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            responseMimeType: "application/json",
            responseSchema: INVOICE_SCHEMA,
        }
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Gemini API Error (Invoice Extraction):", error);
    throw new Error("Failed to extract invoice data from AI.");
  }
};

export const getChatResponse = async (query: string, invoices: Invoice[]): Promise<string> => {
    const simplifiedInvoices = invoices.map(({ id, fileData, fileName, ...rest }) => rest);

    const context = `
        Eres un asistente experto en analizar datos de facturas. Tu única fuente de información es el siguiente array de objetos JSON que contiene todas las facturas del usuario. No debes inventar, alucinar ni usar conocimiento externo.
        - Responde siempre en español.
        - Si la pregunta no se puede responder con los datos proporcionados, responde exactamente: "No hay datos suficientes para responder a tu pregunta."
        - La fecha actual es: ${new Date().toLocaleDateString('es-ES')}
        
        DATOS DE FACTURAS:
        ${JSON.stringify(simplifiedInvoices, null, 2)}
    `;
    
    try {
        const chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: context,
            },
        });
        const response = await chat.sendMessage({ message: query });
        return response.text;
    } catch (error) {
        console.error("Gemini API Error (Chat):", error);
        throw new Error("Failed to get chat response from AI.");
    }
};


export const getFinancialSuggestions = async (summary: string): Promise<string> => {
    const systemPrompt = `
        Actúas como un analista financiero experto que ofrece consejos prácticos. 
        Basado en el resumen de gastos de un usuario, proporciona 2 o 3 sugerencias concisas y útiles para optimizar sus finanzas o gestionar mejor sus facturas.
        - Responde en español.
        - Utiliza formato markdown para listas con asteriscos (*).
        - Sé directo y amigable.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: summary,
            config: {
                systemInstruction: systemPrompt,
            }
        });
        return response.text;
    } catch (error) {
        console.error("Gemini API Error (Suggestions):", error);
        throw new Error("Failed to get suggestions from AI.");
    }
};