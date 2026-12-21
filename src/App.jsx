import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { useEffect } from 'react';
import { store } from './store';
import { logout } from './store/slices/authSlice';
import AppRoutes from './routes';
import ErrorBoundary from './components/ErrorBoundary';
import { ScrollToTop } from './components/common';
import ToastHost from './components/common/ToastHost';

function App() {
  useEffect(() => {
    const clearSession = () => store.dispatch(logout());
    window.addEventListener('vintravel:logout', clearSession);
    return () => window.removeEventListener('vintravel:logout', clearSession);
  }, []);

  return (
    <Provider store={store}>
      <BrowserRouter>
        <ScrollToTop />
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
        <ToastHost />
      </BrowserRouter>
    </Provider>
  );
}

export default App;
