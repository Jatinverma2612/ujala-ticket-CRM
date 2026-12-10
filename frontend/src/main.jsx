import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './App.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CrmDataProvider } from './context/CrmDataContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CrmDataProvider>
          <App />
        </CrmDataProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
