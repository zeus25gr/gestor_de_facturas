
export interface InvoiceConcept {
  descripcion: string;
  cantidad?: number;
  precioUnitario?: number;
  total: number;
}

export interface Invoice {
  id: string;
  proveedor: string;
  numeroFactura: string;
  fecha: string; // YYYY-MM-DD
  importeTotal: number;
  impuestos: number;
  moneda: string;
  estado: 'Pendiente' | 'Pagada';
  conceptos: InvoiceConcept[];
  fileData: string; // base64 data URL
  fileName: string;
}

export interface Settings {
  defaultCurrency: 'EUR' | 'USD' | 'GBP' | 'COP';
}

export type View = 'subir' | 'facturas' | 'analiticas' | 'chatbot' | 'ajustes';

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}