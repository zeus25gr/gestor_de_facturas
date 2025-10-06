import React, { useState, useMemo, useEffect } from 'react';
import { Invoice } from '../types.ts';

interface InvoicesViewProps {
  invoices: Invoice[];
  updateInvoice: (invoice: Invoice) => void;
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ITEMS_PER_PAGE = 20;

const InvoicesView: React.FC<InvoicesViewProps> = ({ invoices, updateInvoice, addToast }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState(''); // YYYY-MM
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pendiente' | 'Pagada'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredInvoices = useMemo(() => {
    return invoices
      .filter(inv => {
        const lowerSearch = searchTerm.toLowerCase();
        const matchesSearch = inv.proveedor.toLowerCase().includes(lowerSearch) || inv.numeroFactura.toLowerCase().includes(lowerSearch);
        const matchesDate = !dateFilter || inv.fecha.startsWith(dateFilter);
        const matchesStatus = statusFilter === 'all' || inv.estado === statusFilter;
        return matchesSearch && matchesDate && matchesStatus;
      })
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  }, [invoices, searchTerm, dateFilter, statusFilter]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateFilter, statusFilter]);

  const totalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);

  const paginatedInvoices = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredInvoices.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [currentPage, filteredInvoices]);


  const handleStatusChange = (invoiceId: string, newStatus: 'Pendiente' | 'Pagada') => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        updateInvoice({ ...invoice, estado: newStatus });
        addToast('Estado de la factura actualizado.', 'success');
    }
  };

  const viewFile = (invoiceId: string) => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (invoice && invoice.fileData) {
        const newWindow = window.open();
        if (newWindow) {
            newWindow.document.write(`<iframe src="${invoice.fileData}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
            newWindow.document.title = invoice.fileName;
        } else {
            addToast('No se pudo abrir la ventana. Revisa tu bloqueador de pop-ups.', 'error');
        }
    } else {
        addToast('No se encontró el archivo de la factura.', 'error');
    }
  };


  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
        <div className="relative w-full md:w-1/3">
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Buscar por proveedor o nº factura..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        </div>
        <div className="flex items-center gap-4">
          <input type="month" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="border border-gray-300 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="border border-gray-300 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="all">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Pagada">Pagada</option>
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Proveedor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nº Factura</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Importe</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedInvoices.length > 0 ? (
              paginatedInvoices.map(invoice => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{invoice.proveedor}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.numeroFactura}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.fecha}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.importeTotal.toFixed(2)} {invoice.moneda}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <select
                      value={invoice.estado}
                      onChange={e => handleStatusChange(invoice.id, e.target.value as any)}
                      className={`rounded-md border-gray-300 focus:ring-indigo-500 focus:border-indigo-500 p-1 ${invoice.estado === 'Pagada' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="Pagada">Pagada</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onClick={() => viewFile(invoice.id)} className="text-indigo-600 hover:text-indigo-900">Ver archivo</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="text-center py-10 text-gray-500">
                  No hay facturas que coincidan con los filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {totalPages > 1 && (
        <div className="flex justify-between items-center pt-4">
          <button 
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          <span className="text-sm text-gray-700">
            Página {currentPage} de {totalPages}
          </span>
          <button 
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
};

export default InvoicesView;