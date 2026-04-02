import React, { useEffect, useState, useCallback } from 'react';
import { getSupabase } from '../services/supabaseService';
import { Solicitud } from '../types';
import { 
  CheckCircle, 
  XCircle, 
  PackageCheck, 
  User, 
  Calendar, 
  Hash, 
  RefreshCcw,
  AlertTriangle,
  Search,
  Filter,
  Clock,
  AlertOctagon,
  Layers
} from 'lucide-react';

interface DashboardProps {
  userEmail?: string; // Optional for public access
  userId?: string;    // Optional for public access
}

type Tab = 'pending' | 'completed' | 'cancelled';

const Dashboard: React.FC<DashboardProps> = ({ userId }) => {
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const [requests, setRequests] = useState<Solicitud[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Estado para el reloj en tiempo real
  const [currentTime, setCurrentTime] = useState(new Date());

  // Estados para exportación
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Estados para filtros dinámicos
  const [filterTurno, setFilterTurno] = useState('');
  const [filterArea, setFilterArea] = useState('');
  const [filterNombre, setFilterNombre] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); 
    return () => clearInterval(timer);
  }, []);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayISO = todayStart.toISOString();

      let query = supabase
        .from('solicitudes_almacen')
        .select('*')
        .gte('fecha_solicitud', todayISO)
        .order('fecha_solicitud', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      setRequests(data || []);
    } catch (err: any) {
      console.error(err);
      setError('Error al cargar las solicitudes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
    
    const supabase = getSupabase();
    if(supabase) {
        const channel = supabase
        .channel('public:solicitudes_almacen')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'solicitudes_almacen' }, () => {
            fetchRequests();
        })
        .subscribe();
        
        return () => { supabase.removeChannel(channel); }
    }

  }, [fetchRequests, currentTime.toDateString()]);

  const handleDeliver = async (id: string) => {
    if (!userId) return; 

    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const { error } = await supabase
        .from('solicitudes_almacen')
        .update({ 
            surtido: true, 
            entregado_por: userId,
            fecha_entrega: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      fetchRequests(); 
    } catch (err: any) {
      alert('Error al marcar como entregado: ' + err.message);
    }
  };

  const handleCancel = async (id: string) => {
    if (!userId) return; 

    const supabase = getSupabase();
    if (!supabase) return;

    if (!window.confirm('¿Estás seguro de cancelar esta solicitud?')) return;

    try {
      const { error } = await supabase
        .from('solicitudes_almacen')
        .update({ cancelado: true }) 
        .eq('id', id);

      if (error) throw error;
      fetchRequests();
    } catch (err: any) {
      alert('Error al cancelar: ' + err.message);
    }
  };

  const exportToExcel = async () => {
    if (!startDate || !endDate) {
      alert('Por favor selecciona ambas fechas (DESDE y HASTA).');
      return;
    }

    setIsExporting(true);
    const supabase = getSupabase();
    if (!supabase) {
      setIsExporting(false);
      return;
    }

    try {
      const endDateTime = `${endDate}T23:59:59`;

      const { data, error } = await supabase
        .from('solicitudes_almacen')
        .select('*')
        .gte('fecha_solicitud', startDate)
        .lte('fecha_solicitud', endDateTime)
        .order('fecha_solicitud', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        alert('No se encontraron registros en el rango de fechas seleccionado.');
        setIsExporting(false);
        return;
      }

      const headers = [
        'Fecha Solicitud', 
        'Turno', 
        'Número de Parte',
        'Batch',
        'Cantidad', 
        'Solicitante', 
        'Estado', 
        'Fecha de Entrega', 
        'Tiempo de Espera (Min)'
      ];
      const csvRows = [headers.join(',')];

      data.forEach((req: Solicitud) => {
        let estado = 'Pendiente';
        if (req.cancelado) estado = 'Cancelado';
        else if (req.surtido) estado = 'Entregado';

        const clean = (text: any) => `"${String(text || '').replace(/"/g, '""')}"`;
        
        const fechaSolRaw = req.fecha_solicitud || req.created_at;
        const fechaEntRaw = req.fecha_entrega;

        const fechaSol = new Date(fechaSolRaw || '');
        const fechaEnt = fechaEntRaw ? new Date(fechaEntRaw) : null;

        const fechaSolStr = fechaSol.toLocaleString();
        const fechaEntStr = fechaEnt ? fechaEnt.toLocaleString() : 'N/A';

        let tiempoEspera = 'N/A';
        if (fechaEnt && fechaSolRaw) {
            const diffMs = fechaEnt.getTime() - fechaSol.getTime();
            const diffMins = Math.floor(diffMs / 60000); 
            tiempoEspera = diffMins.toString();
        }

        const row = [
          clean(fechaSolStr),
          clean(req.turno),
          clean(req.numero_parte),
          clean(req.batch || 'N/A'),
          req.cantidad_solicitada,
          clean(req.nombre_solicitante),
          clean(estado),
          clean(fechaEntStr),
          tiempoEspera
        ];
        
        csvRows.push(row.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reporte_almacen_tiempos_${startDate}_${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (err: any) {
      console.error('Error exportando:', err);
      alert('Hubo un error al generar el reporte.');
    } finally {
      setIsExporting(false);
    }
  };

  const filteredRequests = requests.filter(req => {
    const isCancelled = req.cancelado === true;
    const isCompleted = req.surtido === true;
    let matchesTab = false;

    if (activeTab === 'cancelled') matchesTab = isCancelled;
    else if (activeTab === 'completed') matchesTab = isCompleted && !isCancelled;
    else if (activeTab === 'pending') matchesTab = !isCompleted && !isCancelled;

    if (!matchesTab) return false;

    const matchesTurno = filterTurno ? req.turno === filterTurno : true;
    const matchesArea = filterArea 
      ? (req.area || '').toLowerCase().includes(filterArea.toLowerCase()) 
      : true;
    const matchesNombre = filterNombre 
      ? (req.nombre_solicitante || '').toLowerCase().includes(filterNombre.toLowerCase()) 
      : true;

    return matchesTurno && matchesArea && matchesNombre;
  });

  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Panel de Control (Hoy)</h2>
          <p className="text-gray-500 text-sm">
            {userId ? 'Gestiona el flujo de materiales del día' : 'Vista pública de solicitudes de hoy'}
          </p>
        </div>
        <button 
          onClick={fetchRequests}
          className="p-2 text-primary hover:bg-gray-100 rounded-full transition-colors"
          title="Actualizar datos"
        >
          <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Control Panel: Filters & Export */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 mb-6 space-y-6">
        
        {/* Rango de Fechas y Exportar - SOLO VISIBLE PARA USUARIOS AUTENTICADOS */}
        {userId && (
          <div className="flex flex-col md:flex-row items-end gap-4 pb-6 border-b border-gray-100">
            <div className="w-full md:w-auto">
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Desde:</label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full md:w-40 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Hasta:</label>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full md:w-40 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              />
            </div>
            <button
              onClick={exportToExcel}
              disabled={isExporting}
              className={`w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all shadow-sm ${
                isExporting 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-success hover:bg-green-700 active:scale-95'
              }`}
            >
              {isExporting ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
              {isExporting ? 'Exportando...' : 'Exportar a Excel'}
            </button>
          </div>
        )}

        {/* Filtros Dinámicos - VISIBLES PARA TODOS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Turno - Opciones actualizadas */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase flex items-center gap-1">
              <Filter className="w-3 h-3" /> Turno
            </label>
            <select
              value={filterTurno}
              onChange={(e) => setFilterTurno(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Todos</option>
              <option value="Matutino">Matutino</option>
              <option value="Vespertino">Vespertino</option>
              <option value="Fuera de Horario">Fuera de Horario</option>
            </select>
          </div>

          {/* Área */}
          <div className="relative">
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Área</label>
            <div className="relative">
              <input
                type="text"
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                placeholder="Buscar por área..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>

          {/* Nombre Solicitante */}
          <div className="relative">
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Solicitante</label>
            <div className="relative">
              <input
                type="text"
                value={filterNombre}
                onChange={(e) => setFilterNombre(e.target.value)}
                placeholder="Buscar por nombre..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              />
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 bg-white p-1.5 rounded-xl shadow-sm mb-6 w-full max-w-md mx-auto md:mx-0">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'pending'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-500 hover:text-primary hover:bg-gray-50'
          }`}
        >
          Pendientes
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'completed'
              ? 'bg-success text-white shadow-md'
              : 'text-gray-500 hover:text-success hover:bg-gray-50'
          }`}
        >
          Realizados
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'cancelled'
              ? 'bg-danger text-white shadow-md'
              : 'text-gray-500 hover:text-danger hover:bg-gray-50'
          }`}
        >
          Cancelados
        </button>
      </div>

      {error && (
        <div className="bg-red-100 text-danger p-4 rounded-lg mb-6 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Content */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRequests.length === 0 && !loading ? (
          <div className="col-span-full text-center py-12 text-gray-400 bg-white rounded-2xl border-2 border-dashed border-gray-200">
            <PackageCheck className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No hay solicitudes hoy que coincidan con los filtros.</p>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const isPending = activeTab === 'pending';
            
            // Cálculo de tiempo transcurrido para alertas
            const requestDate = new Date(req.fecha_solicitud || req.created_at || '');
            const elapsedMs = currentTime.getTime() - requestDate.getTime();
            const elapsedMinutes = Math.floor(elapsedMs / 60000);

            // -- ESTILOS CONDICIONALES DE ALERTA --
            let cardBgClass = 'bg-white';
            let cardBorderClass = 'border-gray-200';
            
            // Text colors default
            let textTitleClass = 'text-gray-800';
            let textSecondaryClass = 'text-gray-600';
            let textMutedClass = 'text-gray-400';
            let iconClass = 'text-gray-400';
            let unitLabelClass = 'text-gray-500';
            let quantityClass = 'text-primary';
            
            let waitingTextClass = 'text-gray-500';
            let showWaitingAlert = false;
            let isCritical = false;

            if (isPending && !req.cancelado && !req.surtido) {
                showWaitingAlert = true;
                if (elapsedMinutes > 30) {
                    // ALERTA CRÍTICA: Rojo intenso, texto blanco
                    isCritical = true;
                    cardBgClass = 'bg-red-600';
                    cardBorderClass = 'border-red-700';
                    
                    textTitleClass = 'text-white';
                    textSecondaryClass = 'text-red-100';
                    textMutedClass = 'text-red-200';
                    iconClass = 'text-red-200';
                    unitLabelClass = 'text-red-200';
                    quantityClass = 'text-white';
                    waitingTextClass = 'text-white font-bold animate-pulse';

                } else if (elapsedMinutes > 15) {
                    // ALERTA MEDIA: Amarillo suave
                    cardBgClass = 'bg-yellow-50';
                    cardBorderClass = 'border-yellow-200';
                    waitingTextClass = 'text-yellow-700 font-bold';
                }
            }

            const dateToShow = (activeTab === 'completed' && req.fecha_entrega)
                ? req.fecha_entrega
                : (req.fecha_solicitud || req.created_at || new Date().toISOString());
            
            const dateLabel = activeTab === 'completed' ? 'Entregado:' : 'Solicitado:';

            return (
            <div 
              key={req.id} 
              className={`${cardBgClass} ${cardBorderClass} rounded-xl shadow-sm hover:shadow-md transition-all border overflow-hidden flex flex-col`}
            >
              {/* Barra indicadora superior (solo visible si NO es crítico, ya que el crítico es todo rojo) */}
              {!isCritical && (
                  <div className={`h-2 w-full ${
                    activeTab === 'pending' ? 'bg-amber-400' : 
                    activeTab === 'completed' ? 'bg-success' : 'bg-red-400'
                  }`} />
              )}
              
              <div className="p-5 flex-1">
                {/* Header de Tarjeta Rediseñado para mostrar Parte y Batch con el mismo tamaño */}
                <div className="flex justify-between items-start mb-6">
                  <div className="flex flex-col gap-2">
                    {/* Número de Parte */}
                    <div className="group">
                      <span className={`text-[10px] uppercase font-bold tracking-widest ${isCritical ? 'text-red-200' : 'text-gray-400'}`}>Número de Parte</span>
                      <h3 className={`text-3xl font-black leading-tight ${textTitleClass}`}>{req.numero_parte}</h3>
                    </div>

                    {/* Batch Number - Mismo tamaño que Parte */}
                    {req.batch && (
                      <div className="group mt-1">
                        <span className={`text-[10px] uppercase font-bold tracking-widest ${isCritical ? 'text-red-200' : 'text-gray-400'}`}>Batch / Lote</span>
                        <div className={`text-3xl font-black leading-tight flex items-center gap-2 ${isCritical ? 'text-white' : 'text-primary/70'}`}>
                          <Layers className={`w-6 h-6 shrink-0 ${isCritical ? 'text-red-200' : 'text-primary/40'}`} />
                          <span className="font-mono">{req.batch}</span>
                        </div>
                      </div>
                    )}
                    
                    {showWaitingAlert && (
                        <div className={`flex items-center gap-1 mt-3 text-xs ${waitingTextClass}`}>
                            {isCritical ? <AlertOctagon className="w-4 h-4" /> : <Clock className="w-3 h-3" />}
                            <span>Espera: {elapsedMinutes} min</span>
                        </div>
                    )}
                  </div>
                  
                  <div className="text-right flex flex-col items-end">
                    <div className={`p-3 rounded-xl ${isCritical ? 'bg-white/10' : 'bg-primary/5'} border ${isCritical ? 'border-white/20' : 'border-primary/10'}`}>
                      <span className={`block text-3xl font-black ${quantityClass}`}>{req.cantidad_solicitada}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-tighter ${unitLabelClass}`}>Unidades</span>
                    </div>
                  </div>
                </div>

                <div className={`space-y-3 text-sm ${textSecondaryClass}`}>
                  <div className="flex items-center gap-2">
                    <User className={`w-4 h-4 ${iconClass}`} />
                    <span className="font-medium">{req.nombre_solicitante}</span>
                    <span className={`text-xs ${textMutedClass}`}>({req.numero_empleado})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hash className={`w-4 h-4 ${iconClass}`} />
                    <span>{req.area}</span>
                    {req.turno && (
                      <span className={`ml-2 px-2 py-0.5 rounded text-xs ${isCritical ? 'bg-red-700 text-white' : 'bg-gray-100 text-gray-500'}`}>
                        Turno {req.turno}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className={`w-4 h-4 ${iconClass}`} />
                    <span className={`text-xs font-semibold ${textMutedClass}`}>{dateLabel}</span>
                    <span className="font-medium">{new Date(dateToShow).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Botones de acción */}
              <div className={`p-4 border-t flex gap-2 ${isCritical ? 'border-red-500' : 'bg-gray-50 border-gray-100'}`}>
                {activeTab === 'pending' && (
                  <>
                    {userId ? (
                      <>
                        <button
                            onClick={() => handleDeliver(req.id)}
                            className={`flex-1 text-white py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm ${isCritical ? 'bg-white text-red-700 hover:bg-gray-100' : 'bg-success hover:bg-green-700'}`}
                        >
                            <CheckCircle className="w-4 h-4" /> Entregar
                        </button>
                        <button
                            onClick={() => handleCancel(req.id)}
                            className={`p-2 rounded-lg transition-colors ${isCritical ? 'text-red-200 hover:text-white hover:bg-red-700' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
                            title="Cancelar"
                        >
                            <XCircle className="w-5 h-5" />
                        </button>
                      </>
                    ) : (
                      <div className={`w-full text-center text-sm italic ${isCritical ? 'text-red-200' : 'text-gray-400'}`}>
                        Solo lectura
                      </div>
                    )}
                  </>
                )}
                {activeTab === 'completed' && (
                    <div className="w-full text-center text-success font-medium flex items-center justify-center gap-2 text-sm">
                        <CheckCircle className="w-4 h-4" /> Entregado
                    </div>
                )}
                {activeTab === 'cancelled' && (
                    <div className="w-full text-center text-red-400 font-medium flex items-center justify-center gap-2 text-sm">
                        <XCircle className="w-4 h-4" /> Cancelado
                    </div>
                )}
              </div>
            </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Dashboard;