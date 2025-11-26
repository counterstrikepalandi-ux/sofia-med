import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useTokenRefresh } from "./hooks/useTokenRefresh";

// Layouts
import AppLayout from "./layouts/AppLayout";

// Pages
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import AgendaPage from "./pages/AgendaPage";
import ConfigSegurancaPage from "./pages/ConfigSegurancaPage";
import AdminAgendaPage from "./pages/AdminAgendaPage";
import EncaixePage from "./pages/EncaixePage";
import ConversasPage from "./pages/ConversasPage";
import ClientesPage from "./pages/ClientesPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ConfigAgendaPage from "./pages/ConfigAgendaPage";
import ConsultasPage from "./pages/consultas";
import AdminConsultasPage from "./pages/AdminConsultas";
import AdminClientesPage from "./pages/AdminClientesPage";
import AdminIAPage from "./pages/AdminSofia";
import SofIAPage from "./pages/Sofia";
import LogsPage from "./pages/LogsPage";

// Install dependency
import "@/index.css"; // Make sure the CSS is imported

const queryClient = new QueryClient();

// Componente interno que usa o hook de refresh
const AppContent = () => {
  // Ativa o sistema de refresh automático de token
  useTokenRefresh();

  return (
    <>
      <Toaster />
      <Sonner />
      <AnimatePresence mode="wait">
        <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Auth required routes */}
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Doctor routes */}
            <Route path="/medico" element={<AppLayout />}>
              <Route index element={<Navigate to="/medico/agenda" replace />} />
              <Route path="agenda" element={<AgendaPage />} />
              <Route path="encaixe" element={<EncaixePage />} />
              <Route path="conversas" element={<ConversasPage />} />
              <Route path="clientes" element={<ClientesPage />} />
              <Route path="configuracoes" element={<ConfigAgendaPage />} />
              <Route path="configuracoes-seguranca" element={<ConfigSegurancaPage />} />
              <Route path="consultas" element={<ConsultasPage />} />
              <Route path="sof-ia" element={<SofIAPage />} />
              <Route path="logs" element={<LogsPage />} />              
            </Route>

            {/* Admin routes */}
            <Route path="/admin" element={<AppLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="agenda" element={<AdminAgendaPage />} />
              <Route path="encaixe" element={<EncaixePage />} />
              <Route path="configuracoes-seguranca" element={<ConfigSegurancaPage />} />
              <Route path="conversas" element={<ConversasPage />} />
              <Route path="clientes" element={<AdminClientesPage />} />
              <Route path="configuracoes" element={<ConfigAgendaPage />} />
              <Route path="consultas" element={<AdminConsultasPage />} />              
              <Route path="AdminIAPage" element={<AdminIAPage />} />
              <Route path="logs" element={<LogsPage />} />
            </Route>

            {/* Catch-all route */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AnimatePresence>
      </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;