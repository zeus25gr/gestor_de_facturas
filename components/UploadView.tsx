import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Invoice, Settings, View } from '../types.ts';
import { extractInvoiceData } from '../services/geminiService.ts';
import { LoaderIcon, XIcon, ImageIcon } from './icons.tsx';

declare const pdfjsLib: any;

interface UploadViewProps {
  addInvoice: (invoice: Omit<Invoice, 'id'>) => void;
  settings: Settings;
  navigateTo: (view: View) => void;
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ALLOWED_FILE_TYPES = ['image/png', 'image/jpeg', 'application/pdf'];

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const processPdfForAnalysis = async (file: File): Promise<{ previewImageBase64: string, textContent: string }> => {
    try {
        const fileBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(fileBuffer).promise;

        if (pdf.numPages === 0) {
            throw new Error("El PDF está vacío y no contiene páginas.");
        }

        const page = await pdf.getPage(1);

        // Generate preview image for the API
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error("No se pudo crear el contexto del canvas para la vista previa.");
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: context, viewport }).promise;
        const previewImageBase64 = canvas.toDataURL('image/jpeg');

        // Extract text from all pages for the API
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const currentPage = await pdf.getPage(i);
            const textContent = await currentPage.getTextContent();
            fullText += textContent.items.map((item: any) => item.str).join(' ');
        }
        
        return { previewImageBase64, textContent: fullText };
    } catch (error: any) {
        console.error("Error procesando el PDF:", error);
        if (error.name === 'PasswordException') {
            throw new Error("El PDF está protegido con contraseña y no se puede procesar.");
        }
        throw new Error("No se pudo procesar el archivo PDF. Puede que esté dañado o corrupto.");
    }
};


const UploadView: React.FC<UploadViewProps> = ({ addInvoice, settings, navigateTo, addToast }) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null); // For images
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [extractedData, setExtractedData] = useState<Partial<Omit<Invoice, 'id' | 'fileData' | 'fileName'>>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);

  const resetForm = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setExtractedData({});
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
    if (pdfCanvasRef.current) {
        const context = pdfCanvasRef.current.getContext('2d');
        context?.clearRect(0, 0, pdfCanvasRef.current.width, pdfCanvasRef.current.height);
    }
  }, []);

  useEffect(() => {
    if (!file) {
        setPreviewUrl(null);
        return;
    }

    let isCancelled = false;

    const generatePreview = async () => {
        setPreviewUrl(null); // Clear image preview if it exists
        try {
            if (file.type === 'application/pdf' && pdfCanvasRef.current) {
                const canvas = pdfCanvasRef.current;
                const fileBuffer = await file.arrayBuffer();
                const pdf = await pdfjsLib.getDocument(fileBuffer).promise;
                if (isCancelled) return;
                const page = await pdf.getPage(1);
                if (isCancelled) return;
                
                const containerWidth = canvas.parentElement?.clientWidth || 300;
                const viewport = page.getViewport({ scale: 1 });
                const scale = containerWidth / viewport.width;
                const scaledViewport = page.getViewport({ scale });
                
                const context = canvas.getContext('2d');
                if (!context) return;
                
                canvas.height = scaledViewport.height;
                canvas.width = scaledViewport.width;
                
                await page.render({ canvasContext: context, viewport: scaledViewport }).promise;
            } else if (file.type.startsWith('image/')) {
                const url = await fileToBase64(file);
                if (!isCancelled) setPreviewUrl(url);
            }
        } catch (error) {
            console.error("Error generating preview:", error);
            addToast("No se pudo generar la vista previa del archivo.", 'error');
            resetForm();
        }
    };

    generatePreview();

    return () => { isCancelled = true; };
  }, [file, addToast, resetForm]);

  const handleFileSelect = (selectedFile: File | null) => {
    if (selectedFile && ALLOWED_FILE_TYPES.includes(selectedFile.type)) {
      setFile(selectedFile);
    } else if (selectedFile) {
      addToast('Por favor, sube un archivo PNG, JPG o PDF.', 'error');
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setExtractedData({});
    try {
        let imageBase64ForApi: string;
        let mimeTypeForApi: string;
        let pdfText: string | undefined;

        if (file.type === 'application/pdf') {
            const { previewImageBase64, textContent } = await processPdfForAnalysis(file);
            imageBase64ForApi = previewImageBase64;
            mimeTypeForApi = 'image/jpeg';
            pdfText = textContent;
        } else {
            imageBase64ForApi = await fileToBase64(file);
            mimeTypeForApi = file.type;
        }

        const cleanBase64 = imageBase64ForApi.split(',')[1];
        const data = await extractInvoiceData(cleanBase64, mimeTypeForApi, pdfText);
        setExtractedData({
            ...data,
            moneda: data.moneda || settings.defaultCurrency,
        });
        addToast('Análisis completado. Verifica los datos.', 'success');
    } catch (error: any) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Ocurrió un error inesperado durante el análisis.';
      addToast(errorMessage, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    
    const formData = new FormData(e.target as HTMLFormElement);
    const newInvoiceData = {
      proveedor: (formData.get('proveedor') as string),
      numeroFactura: (formData.get('numeroFactura') as string),
      fecha: formData.get('fecha') as string,
      importeTotal: parseFloat(formData.get('importeTotal') as string),
      impuestos: parseFloat(formData.get('impuestos') as string),
      moneda: formData.get('moneda') as string,
      estado: 'Pendiente' as const,
      conceptos: extractedData.conceptos || [],
      fileName: file.name,
      fileData: await fileToBase64(file),
    };

    if (!newInvoiceData.proveedor.trim() || !newInvoiceData.numeroFactura.trim() || !newInvoiceData.fecha) {
        addToast("Los campos 'Proveedor', 'Nº Factura' y 'Fecha' son obligatorios.", 'error');
        return;
    }

    if (isNaN(newInvoiceData.importeTotal) || newInvoiceData.importeTotal <= 0) {
        addToast("El 'Importe Total' debe ser un número positivo.", 'error');
        return;
    }
    
    addInvoice({
      ...newInvoiceData,
      proveedor: newInvoiceData.proveedor.trim(),
      numeroFactura: newInvoiceData.numeroFactura.trim(),
    });
    addToast('Factura guardada correctamente.', 'success');
    resetForm();
    navigateTo('facturas');
  };

  const dropZoneClasses = `border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${
    isDragOver ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-indigo-500'
  }`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">1. Sube tu factura</h2>
        {!file ? (
             <div 
                className={dropZoneClasses}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleFileSelect(e.dataTransfer.files[0]); }}
            >
                <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">
                    <span className="font-medium text-indigo-600">Arrastra y suelta un archivo</span> o haz clic para seleccionar
                </p>
                <p className="mt-1 text-xs text-gray-500">PNG, JPG o PDF</p>
                <input type="file" ref={fileInputRef} className="hidden" accept={ALLOWED_FILE_TYPES.join(',')} onChange={(e) => handleFileSelect(e.target.files?.[0] || null)} />
            </div>
        ) : (
            <div className="mt-4">
                 <div className="mx-auto mb-4 rounded-md shadow-sm border overflow-hidden flex justify-center items-center bg-gray-100 min-h-[10rem] max-h-80">
                    {file.type === 'application/pdf' ? (
                        <canvas ref={pdfCanvasRef} className="max-w-full max-h-80 object-contain" />
                    ) : previewUrl ? (
                        <img src={previewUrl} alt="Vista previa de la factura" className="max-w-full max-h-80 object-contain" />
                    ) : null}
                </div>
                <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                    <span className="text-sm text-gray-800 truncate">{file.name}</span>
                    <button onClick={resetForm} className="text-red-500 hover:text-red-700">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
        )}
        <button onClick={handleAnalyze} disabled={!file || isAnalyzing} className="w-full bg-indigo-600 text-white font-semibold py-2.5 mt-6 rounded-lg disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {isAnalyzing ? <><LoaderIcon className="animate-spin h-5 w-5 text-white" /> Analizando...</> : '✨ Iniciar análisis con IA'}
        </button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">2. Verifica los datos extraídos</h2>
        <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="proveedor" className="block text-sm font-medium text-gray-700">Proveedor</label>
                    <input type="text" name="proveedor" defaultValue={extractedData.proveedor || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" placeholder="No detectado" required/>
                </div>
                <div>
                    <label htmlFor="numeroFactura" className="block text-sm font-medium text-gray-700">Nº Factura</label>
                    <input type="text" name="numeroFactura" defaultValue={extractedData.numeroFactura || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" placeholder="No detectado" required/>
                </div>
            </div>
             <div>
                <label htmlFor="fecha" className="block text-sm font-medium text-gray-700">Fecha</label>
                <input type="date" name="fecha" defaultValue={extractedData.fecha || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" required/>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label htmlFor="importeTotal" className="block text-sm font-medium text-gray-700">Importe Total</label>
                    <input type="number" step="0.01" name="importeTotal" defaultValue={extractedData.importeTotal || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" placeholder="0.00" required/>
                </div>
                 <div>
                    <label htmlFor="impuestos" className="block text-sm font-medium text-gray-700">Impuestos</label>
                    <input type="number" step="0.01" name="impuestos" defaultValue={extractedData.impuestos || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" placeholder="0.00" />
                </div>
                <div>
                    <label htmlFor="moneda" className="block text-sm font-medium text-gray-700">Moneda</label>
                    <input type="text" name="moneda" defaultValue={extractedData.moneda || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" placeholder="EUR" />
                </div>
            </div>
            <div>
                <h3 className="text-md font-semibold text-gray-800">Conceptos</h3>
                <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                     {(extractedData.conceptos && extractedData.conceptos.length > 0) ? extractedData.conceptos.map((item, index) => (
                         <div key={index} className="grid grid-cols-4 gap-2 text-sm p-2 bg-gray-50 rounded">
                            <span className="col-span-2 truncate" title={item.descripcion}>{item.descripcion}</span>
                            <span className="text-right">{item.cantidad || 'N/A'} x {item.precioUnitario?.toFixed(2) || 'N/A'}</span>
                            <span className="text-right font-medium">{item.total?.toFixed(2) || 'N/A'}</span>
                        </div>
                     )) : <p className="text-sm text-gray-500">No se detectaron conceptos.</p>}
                </div>
            </div>
            <div className="flex justify-end pt-4">
                <button type="submit" disabled={isAnalyzing || !extractedData.proveedor} className="bg-indigo-600 text-white font-semibold py-2.5 px-6 rounded-lg disabled:bg-indigo-300 disabled:cursor-not-allowed">
                    Guardar en base de datos
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default UploadView;