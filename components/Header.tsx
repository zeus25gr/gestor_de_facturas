import React from 'react';
import { View } from '../types.ts';

interface HeaderProps {
  currentView: View;
}

const viewTitles: Record<View, string> = {
  subir: 'Subir Factura',
  facturas: 'Listado de Facturas',
  analiticas: 'Análisis Financiero',
  chatbot: 'Asistente IA',
  ajustes: 'Ajustes y Exportación',
};

const Header: React.FC<HeaderProps> = ({ currentView }) => {
  return (
    <header className="h-16 bg-white border-b flex items-center px-6 flex-shrink-0">
      <h1 className="text-xl font-semibold text-gray-800">{viewTitles[currentView]}</h1>
    </header>
  );
};

export default Header;