import React, { useMemo, useState } from 'react';
import { Invoice, Settings } from '../types.ts';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getFinancialSuggestions } from '../services/geminiService.ts';
import { LoaderIcon } from './icons.tsx';

interface AnalyticsViewProps {
  invoices: Invoice[];
  settings: Settings;
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ invoices, settings, addToast }) => {
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState('');

  const analyticsData = useMemo(() => {
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    const pendingCount = invoices.filter(i => i.estado === 'Pendiente').length;
    const paidCount = invoices.filter(i => i.estado === 'Pagada').length;
    
    const totalSpentMonth = invoices
      .filter(i => i.fecha.startsWith(currentMonthStr))
      .reduce((sum, i) => sum + i.importeTotal, 0);

    const monthlyData = invoices.reduce((acc, inv) => {
      const month = inv.fecha.substring(0, 7); // YYYY-MM
      acc[month] = (acc[month] || 0) + inv.importeTotal;
      return acc;
    }, {} as Record<string, number>);

    const chartData = Object.keys(monthlyData).sort().map(month => ({
      name: month,
      Gasto: monthlyData[month],
    }));

    const providerSpending = invoices.reduce((acc, inv) => {
      acc[inv.proveedor] = (acc[inv.proveedor] || 0) + inv.importeTotal;
      return acc;
    }, {} as Record<string, number>);

    const topProviders = Object.entries(providerSpending)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    return { pendingCount, paidCount, totalSpentMonth, chartData, topProviders };
  }, [invoices]);

  const fetchSuggestions = async () => {
    if (invoices.length < 3) {
      addToast('Necesitas al menos 3 facturas para obtener sugerencias.', 'info');
      return;
    }
    setIsLoadingSuggestions(true);
    setSuggestions('');
    try {
        const summary = `
            Resumen de gastos del usuario:
            - Gasto total este mes: ${analyticsData.totalSpentMonth.toFixed(2)} ${settings.defaultCurrency}
            - Top 5 proveedores por gasto total:
            ${analyticsData.topProviders.map(([name, total]) => `  - ${name}: ${total.toFixed(2)} ${settings.defaultCurrency}`).join('\n')}
            - Total facturas: ${invoices.length}
            - Facturas pendientes: ${analyticsData.pendingCount}
        `;
        const result = await getFinancialSuggestions(summary);
        setSuggestions(result);
    } catch(error) {
        addToast('Error al generar sugerencias.', 'error');
    } finally {
        setIsLoadingSuggestions(false);
    }
  };

  const renderSuggestions = () => {
    let html = suggestions
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<li>$1</li>');
    return <ul className="list-disc pl-5 space-y-1" dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Stat Cards */}
        <div className="bg-white p-5 rounded-lg shadow-md flex items-center justify-between">
            <div><p className="text-sm font-medium text-gray-500">Facturas Pendientes</p><p className="text-3xl font-bold">{analyticsData.pendingCount}</p></div>
            <div className="w-12 h-12 flex items-center justify-center bg-yellow-100 rounded-full"><svg className="w-6 h-6 text-yellow-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-md flex items-center justify-between">
            <div><p className="text-sm font-medium text-gray-500">Facturas Pagadas</p><p className="text-3xl font-bold">{analyticsData.paidCount}</p></div>
            <div className="w-12 h-12 flex items-center justify-center bg-green-100 rounded-full"><svg className="w-6 h-6 text-green-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-md flex items-center justify-between">
            <div><p className="text-sm font-medium text-gray-500">Gasto Total (Este mes)</p><p className="text-3xl font-bold">{analyticsData.totalSpentMonth.toFixed(2)} {settings.defaultCurrency}</p></div>
            <div className="w-12 h-12 flex items-center justify-center bg-indigo-100 rounded-full"><svg className="w-6 h-6 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path></svg></div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
          <h3 className="font-semibold mb-4">Gasto Mensual</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Gasto" stroke="#4f46e5" activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="font-semibold mb-4">Top 5 Proveedores</h3>
          <ul className="space-y-3">
            {analyticsData.topProviders.length > 0 ? analyticsData.topProviders.map(([name, total]) => (
                <li key={name} className="flex justify-between items-center">
                    <span className="text-sm font-medium truncate pr-2">{name}</span>
                    <span className="text-sm font-semibold text-gray-700 whitespace-nowrap">{total.toFixed(2)} {settings.defaultCurrency}</span>
                </li>
            )) : <p className="text-sm text-gray-500">No hay datos de proveedores.</p>}
          </ul>
        </div>
      </div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Sugerencias Financieras IA</h3>
            <button onClick={fetchSuggestions} disabled={isLoadingSuggestions} className="bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center gap-2 disabled:bg-indigo-300 disabled:cursor-not-allowed">
                {isLoadingSuggestions ? <><LoaderIcon className="animate-spin h-4 w-4" /> Generando...</> : '✨ Obtener Sugerencias'}
            </button>
        </div>
        <div className="text-sm text-gray-600 p-4 bg-indigo-50 rounded-lg min-h-[80px]">
            {!suggestions && !isLoadingSuggestions && <p>Haz clic en el botón para obtener sugerencias personalizadas sobre cómo optimizar tus gastos.</p>}
            {isLoadingSuggestions && <p>Analizando tus datos...</p>}
            {suggestions && renderSuggestions()}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsView;