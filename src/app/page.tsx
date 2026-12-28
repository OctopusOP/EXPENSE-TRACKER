'use client';

import { App } from '../App';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';

function Account() {
  const { user } = useAuth();
  return <App key={user?.uid} />;
}

export default function Home() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Account />
      </AuthProvider>
    </ToastProvider>
  );
}
