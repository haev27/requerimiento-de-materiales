import React, { useState, useEffect } from 'react';
import { initSupabase, loadStoredConfig } from '../services/supabaseService';
import { Database, AlertCircle } from 'lucide-react';

interface ConfigModalProps {
  onConfigured: () => void;
}

/**
 * This component now serves primarily as an indicator that 
 * environment variables are missing, as manual configuration 
 * persistence has been removed for security.
 */
const ConfigModal: React.FC<ConfigModalProps> = ({ onConfigured }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Attempt to use automatic configuration from env vars
    const configExists = loadStoredConfig();
    if (configExists) {
      const success = initSupabase();
      if (success) {
        setIsOpen(false);
        onConfigured();
      }
    } else {
        setError('Configuración no encontrada. Por favor, asegúrate de que las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY estén configuradas.');
    }
  }, [onConfigured]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 text-center">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 border-t-4 border-primary">
        <div className="flex flex-col items-center gap-4 mb-6 text-primary">
          <Database className="w-12 h-12" />
          <h2 className="text-xl font-bold">Error de Configuración</h2>
        </div>
        
        <div className="bg-red-50 text-red-700 p-4 rounded-lg flex flex-col items-center gap-3 text-sm mb-6">
          <AlertCircle className="w-6 h-6" />
          <p className="font-medium">
            {error || 'No se pudo conectar con la base de datos automáticamente.'}
          </p>
        </div>

        <p className="text-slate-600 text-sm mb-4">
          La aplicación requiere que las credenciales de Supabase se pasen a través de variables de entorno (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).
        </p>

        <div className="text-xs text-slate-400 italic">
          Si eres el administrador, verifica la configuración de tu entorno de despliegue.
        </div>
      </div>
    </div>
  );
};

export default ConfigModal;
