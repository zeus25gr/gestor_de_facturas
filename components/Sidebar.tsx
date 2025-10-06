import React from 'react';
import { View } from '../types.ts';
import { UploadIcon, FileTextIcon, BarChartIcon, BotIcon, SettingsIcon } from './icons.tsx';

interface SidebarProps {
  currentView: View;
  setCurrentView: (view: View) => void;
}

const navItems: { view: View; label: string; icon: React.FC }[] = [
  { view: 'subir', label: 'Subir', icon: UploadIcon },
  { view: 'facturas', label: 'Facturas', icon: FileTextIcon },
  { view: 'analiticas', label: 'Analíticas', icon: BarChartIcon },
  { view: 'chatbot', label: 'Chatbot', icon: BotIcon },
  { view: 'ajustes', label: 'Ajustes', icon: SettingsIcon },
];

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView }) => {
  return (
    <aside className="w-64 bg-gray-800 text-white flex-shrink-0 flex-col hidden sm:flex">
      <div className="h-16 flex items-center justify-center text-2xl font-bold border-b border-gray-700">
        FacturaIA
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map(({ view, label, icon: Icon }) => {
          const isActive = currentView === view;
          const linkClasses = `flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
            isActive ? 'bg-indigo-600' : 'hover:bg-gray-700'
          }`;
          return (
            <a
              key={view}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentView(view);
              }}
              className={linkClasses}
            >
              <Icon />
              {label}
            </a>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;