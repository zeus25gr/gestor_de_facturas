
import React from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
}

const typeClasses = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  info: 'bg-blue-500',
};

const Toast: React.FC<ToastProps> = ({ message, type }) => {
  return (
    <div className={`text-white py-2 px-4 rounded-lg shadow-lg animate-fade-in-down ${typeClasses[type]}`}>
      <p>{message}</p>
    </div>
  );
};

export default Toast;
