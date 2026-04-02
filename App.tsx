import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { getSupabase, clearStoredConfig, loadStoredConfig } from './services/supabaseService';
import RequestForm from './components/RequestForm';
import Dashboard from './components/Dashboard';
import AuthModal from './components/AuthModal';
import ConfigModal from './components/ConfigModal';
import { User as UserIcon, LogOut, LayoutGrid, PlusCircle, Box, Settings } from 'lucide-react';

const AppContent: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  // Initialize dbConfigured based on loadStoredConfig (env vars)
  const [dbConfigured, setDbConfigured] = useState(() => !!loadStoredConfig());
  const location = useLocation();

  const checkUser = async () => {
    const supabase = getSupabase();
    if (supabase) {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
    }
  };

  useEffect(() => {
    if (dbConfigured) {
      checkUser();
      const supabase = getSupabase();
      if (supabase) {
        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user || null);
        });
        return () => {
          authListener.subscription.unsubscribe();
        };
      }
    }
  }, [dbConfigured]);

  const handleLogout = async () => {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
      setUser(null);
    }
  };

  const resetConfig = () => {
    if(confirm("¿Quieres desconectar la sesión actual?")) {
        clearStoredConfig();
        setDbConfigured(false);
        // We reload to see if env vars re-init or show error modal
        window.location.reload();
    }
  }

  if (!dbConfigured) {
    return <ConfigModal onConfigured={() => setDbConfigured(true)} />;
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-slate-800">
      {/* Navbar - Azul Oscuro */}
      <header className="bg-primary shadow-lg sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 text-white p-2 rounded-lg backdrop-blur-sm">
              <Box className="w-6 h-6" />
            </div>
            <Link to="/" className="text-xl font-bold text-white tracking-tight hidden sm:block">
              Requerimiento de <span className="text-blue-200">Material</span>
            </Link>
          </div>

          <nav className="flex items-center gap-4">
             {/* Public Links */}
            <Link 
                to="/dashboard" 
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === '/dashboard' ? 'bg-white/20 text-white' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}
            >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden md:inline">Panel</span>
            </Link>
            
            {user ? (
              <>
                <Link 
                  to="/" 
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === '/' ? 'bg-white/20 text-white' : 'text-blue-100 hover:text-white hover:bg-white/10'}`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span className="hidden md:inline">Solicitar</span>
                </Link>
                <div className="h-6 w-px bg-blue-700 mx-2"></div>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-blue-100 font-medium hidden md:block">
                        {user.email}
                    </span>
                    <button 
                        onClick={handleLogout}
                        className="p-2 text-blue-200 hover:text-white hover:bg-white/10 rounded-full transition-all"
                        title="Cerrar Sesión"
                    >
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
              </>
            ) : (
                <>
                <Link 
                  to="/" 
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === '/' ? 'bg-white/20 text-white' : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span className="hidden md:inline">Nueva Solicitud</span>
                </Link>
                <button
                    onClick={() => setAuthModalOpen(true)}
                    className="flex items-center gap-2 bg-white hover:bg-gray-100 text-primary px-5 py-2 rounded-full text-sm font-bold shadow-md transition-all border border-transparent"
                >
                    <UserIcon className="w-4 h-4" />
                    <span>Login Materialista</span>
                </button>
              </>
            )}
            <button onClick={resetConfig} title="Resetear conexión" className="ml-2 text-xs text-blue-400 hover:text-white">
                <Settings className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<RequestForm />} />
          <Route 
            path="/dashboard" 
            element={<Dashboard userEmail={user?.email} userId={user?.id} />} 
          />
        </Routes>
      </main>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={() => setAuthModalOpen(false)} 
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
};

export default App;
