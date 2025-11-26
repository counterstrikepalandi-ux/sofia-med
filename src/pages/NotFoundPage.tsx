
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Button } from "@/components/ui/button";
import { motion } from 'framer-motion';

const NotFoundPage = () => {
  const { isAuthenticated, user } = useAuthStore();
  
  // Determine where to redirect the user based on their auth status and role
  const getRedirectPath = () => {
    if (!isAuthenticated) return '/login';
    return user?.tipo === 'admin' ? '/admin/dashboard' : '/medico/agenda';
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="mb-8">
          <motion.div
            initial={{ scale: 0.9, rotateZ: 0 }}
            animate={{ scale: 1, rotateZ: [0, -5, 5, -5, 0] }}
            transition={{ 
              scale: { duration: 0.5 },
              rotateZ: { duration: 0.8, delay: 0.3 }
            }}
            className="inline-block"
          >
            <span className="text-8xl font-bold text-sofia-600">404</span>
          </motion.div>
        </div>
        
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Página não encontrada</h1>
        <p className="text-gray-600 mb-8">
          Desculpe, a página que você está procurando não existe ou foi movida.
        </p>
        
        <Link to={getRedirectPath()}>
          <Button className="bg-sofia-600 hover:bg-sofia-700">
            Voltar para {isAuthenticated ? 'o sistema' : 'o login'}
          </Button>
        </Link>
      </motion.div>
    </div>
  );
};

export default NotFoundPage;
