import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfig } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let supabaseInstance: SupabaseClient | null = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  try {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error("Error al inicializar el cliente de Supabase:", error);
  }
}

export const getSupabase = (): SupabaseClient | null => {
  return supabaseInstance;
};

export const initSupabase = (): boolean => {
  return supabaseInstance !== null;
};

export const loadStoredConfig = (): SupabaseConfig | null => {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    return { url: SUPABASE_URL, key: SUPABASE_ANON_KEY };
  }
  return null;
};

export const clearStoredConfig = () => {
  supabaseInstance = null;
};
