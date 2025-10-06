import React, { useState, useCallback } from 'react';
import { Invoice, Settings, View, ToastMessage } from './types.ts';
import useLocalStorage from './hooks/useLocalStorage.ts';
import Sidebar from './components/Sidebar.tsx';
import Header from './components/Header.tsx';
import UploadView from './components/UploadView.tsx';
import InvoicesView from './components/InvoicesView.tsx';
import AnalyticsView from './components/AnalyticsView.tsx';
import ChatbotView from './components/ChatbotView.tsx';
import SettingsView from './components/SettingsView.tsx';
import Toast from './components/Toast.tsx';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('subir');
  const [invoices, setInvoices] = useLocalStorage<Invoice[]>('facturaIA_invoices', []);
  const [settings, setSettings] = useLocalStorage<Settings>('facturaIA_settings', { defaultCurrency: 'EUR' });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToasts(prevToasts => [...prevToasts, { id, message, type }]);
    setTimeout(() => {
      setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
    }, 4000);
  }, []);

  const addInvoice = (invoice: Omit<Invoice, 'id'>) => {
    const newInvoice: Invoice = { ...invoice, id: `inv_${Date.now()}` };
    setInvoices(prev => [...prev, newInvoice]);
  };

  const updateInvoice = (updatedInvoice: Invoice) => {
    setInvoices(prev => prev.map(inv => inv.id === updatedInvoice.id ? updatedInvoice : inv));
  };
  
  const renderView = () => {
    switch (currentView) {
      case 'subir':
        return <UploadView addInvoice={addInvoice} settings={settings} navigateTo={setCurrentView} addToast={addToast} />;
      case 'facturas':
        return <InvoicesView invoices={invoices} updateInvoice={updateInvoice} addToast={addToast}/>;
      case 'analiticas':
        return <AnalyticsView invoices={invoices} settings={settings} addToast={addToast} />;
      case 'chatbot':
        return <ChatbotView invoices={invoices} />;
      case 'ajustes':
        return <SettingsView invoices={invoices} settings={settings} setSettings={setSettings} addToast={addToast} />;
      default:
        return <UploadView addInvoice={addInvoice} settings={settings} navigateTo={setCurrentView} addToast={addToast} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
      <main className="flex-1 flex flex-col overflow-auto">
        <Header currentView={currentView} />
        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          {renderView()}
        </div>
      </main>
      <div className="fixed top-5 right-5 z-50 space-y-2">
        {toasts.map(toast => (
          <Toast key={toast.id} message={toast.message} type={toast.type} />
        ))}
      </div>
    </div>
  );
};

export default App;