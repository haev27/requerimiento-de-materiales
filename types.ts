export interface Solicitud {
  id: string;
  created_at?: string;
  fecha_solicitud?: string;
  numero_parte: string;
  cantidad_solicitada: number;
  area: string;
  nombre_solicitante: string;
  numero_empleado: number;
  surtido: boolean;
  entregado_por: string | null;
  fecha_entrega?: string; // New field for delivery timestamp
  cancelado?: boolean; 
  solo_fecha?: string;
  solo_hora?: string;
  turno?: string;
  batch?: string; // Changed to string to preserve leading zeros (e.g., '0005')
}

export interface UserProfile {
  id: string;
  email: string;
}

export interface SupabaseConfig {
  url: string;
  key: string;
}