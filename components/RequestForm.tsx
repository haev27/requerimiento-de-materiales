import React, { useState } from 'react';
import { getSupabase } from '../services/supabaseService';
import { Send, CheckCircle, Package, User, MapPin, Hash, Clipboard, Layers } from 'lucide-react';

const RequestForm: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    numero_parte: '',
    cantidad_solicitada: '',
    area: '',
    nombre_solicitante: '',
    numero_empleado: '',
    batch: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const supabase = getSupabase();
    if (!supabase) {
      setError('Error de conexión con la base de datos.');
      setLoading(false);
      return;
    }

    try {
      const { error: dbError } = await supabase
        .from('solicitudes_almacen')
        .insert([{
          numero_parte: formData.numero_parte,
          cantidad_solicitada: parseInt(formData.cantidad_solicitada),
          area: formData.area,
          nombre_solicitante: formData.nombre_solicitante,
          numero_empleado: parseInt(formData.numero_empleado),
          batch: formData.batch || null, // Guardado como string directamente para preservar ceros
          surtido: false // Default
        }]);

      if (dbError) throw dbError;

      setSuccess(true);
      setFormData({
        numero_parte: '',
        cantidad_solicitada: '',
        area: '',
        nombre_solicitante: '',
        numero_empleado: '',
        batch: ''
      });
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error al enviar la solicitud.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        <div className="bg-primary p-6 text-white text-center">
          <h1 className="text-2xl font-bold">Solicitud de Material</h1>
          <p className="text-blue-200 opacity-90 text-sm mt-1">Complete el formulario para solicitar insumos al almacén</p>
        </div>

        <div className="p-8">
          {success && (
            <div className="mb-6 bg-green-50 border border-success text-success p-4 rounded-xl flex items-center gap-3 animate-fade-in-down">
              <CheckCircle className="w-6 h-6 flex-shrink-0" />
              <div>
                <p className="font-semibold">¡Solicitud Enviada!</p>
                <p className="text-sm opacity-90">Tu requerimiento ha sido registrado exitosamente.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Parte */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Package className="w-4 h-4 text-gray-400" />
                  Número de Parte
                </label>
                <input
                  required
                  name="numero_parte"
                  type="text"
                  value={formData.numero_parte}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  placeholder="Ej. AB-1234"
                />
              </div>

              {/* Batch (Texto con teclado numérico) */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-gray-400" />
                  Batch (Lote)
                </label>
                <input
                  name="batch"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={formData.batch}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all font-mono"
                  placeholder="Ej. 0005"
                />
              </div>

              {/* Cantidad */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Clipboard className="w-4 h-4 text-gray-400" />
                  Cantidad Solicitada
                </label>
                <input
                  required
                  name="cantidad_solicitada"
                  type="number"
                  min="1"
                  value={formData.cantidad_solicitada}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  placeholder="Ej. 5"
                />
              </div>

              {/* Area (Selector Estandarizado) */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  Área / Departamento
                </label>
                <div className="relative">
                  <select
                    required
                    name="area"
                    value={formData.area}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all appearance-none text-gray-700"
                  >
                    <option value="" disabled>Selecciona un área...</option>
                    <option value="Mascarilla">Mascarilla</option>
                    <option value="Anestesia">Anestesia</option>
                    <option value="Custom">Custom</option>
                    <option value="Mistys">Mistys</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>

              {/* Solicitante */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  Nombre Solicitante
                </label>
                <input
                  required
                  name="nombre_solicitante"
                  type="text"
                  value={formData.nombre_solicitante}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  placeholder="Nombre completo"
                />
              </div>

              {/* Numero Empleado */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Hash className="w-4 h-4 text-gray-400" />
                  Número de Empleado
                </label>
                <input
                  required
                  name="numero_empleado"
                  type="number"
                  value={formData.numero_empleado}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  placeholder="Ej. 5500"
                />
              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all transform hover:scale-[1.01] active:scale-[0.99] ${
                loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-success hover:bg-green-700'
              }`}
            >
              {loading ? (
                'Enviando...'
              ) : (
                <>
                  Enviar Solicitud <Send className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RequestForm;