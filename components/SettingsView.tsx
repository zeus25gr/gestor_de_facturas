import React from 'react';
import { Invoice, Settings } from '../types.ts';

interface SettingsViewProps {
  invoices: Invoice[];
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ invoices, settings, setSettings, addToast }) => {

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSettings(prev => ({ ...prev, defaultCurrency: e.target.value as Settings['defaultCurrency'] }));
    addToast('Moneda por defecto actualizada.', 'success');
  };

  const exportToCSV = () => {
    if (invoices.length === 0) {
      addToast('No hay facturas para exportar.', 'info');
      return;
    }

    const headers = ['ID', 'Proveedor', 'NumeroFactura', 'Fecha', 'ImporteTotal', 'Impuestos', 'Moneda', 'Estado'];
    const csvRows = [headers.join(',')];
    
    invoices.forEach(inv => {
      const row = [inv.id, `"${inv.proveedor.replace(/"/g, '""')}"`, `"${inv.numeroFactura}"`, inv.fecha, inv.importeTotal, inv.impuestos, inv.moneda, inv.estado];
      csvRows.push(row.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `facturas_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Exportación CSV iniciada.', 'success');
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Exportar Datos</h2>
        <p className="text-sm text-gray-600 mb-4">Exporta todas tus facturas a un archivo CSV.</p>
        <button onClick={exportToCSV} className="bg-indigo-600 text-white font-semibold py-2.5 px-6 rounded-lg">
          Exportar a CSV
        </button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Configuración General</h2>
        <div className="max-w-xs">
          <label htmlFor="default-currency" className="block text-sm font-medium text-gray-700">Moneda por defecto</label>
          <select id="default-currency" value={settings.defaultCurrency} onChange={handleCurrencyChange} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
            <option>EUR</option>
            <option>USD</option>
            <option>GBP</option>
            <option>COP</option>
          </select>
          <p className="mt-2 text-xs text-gray-500">Esta moneda se usará si no se detecta una en la factura.</p>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;