import React from 'react';
import { ShoppingCart, Calendar, LogOut, Store, Scan } from 'lucide-react';
import PointOfSale from './PointOfSale';
import CalendarView from './CalendarView';
import ScannerView from './ScannerView';
import ConnectedDevices from './ConnectedDevices';
import { Product, Sale, DailySummary, Category } from '../types';
import { DeviceInfo } from '../utils/deviceDetection';
import { ConnectedDevice, SyncManager } from '../utils/syncManager';

interface DashboardProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  dailySales: Sale[];
  dailySummaries: DailySummary[];
  currentView: 'pos' | 'calendar' | 'scanner';
  setCurrentView: React.Dispatch<React.SetStateAction<'pos' | 'calendar' | 'scanner'>>;
  addSale: (sale: Sale) => void;
  addScannedProducts: (products: Product[]) => void;
  finalizeDayWithSummary: (summary: DailySummary) => void;
  onLogout: () => void;
  currentDevice: DeviceInfo | null;
  connectedDevices: ConnectedDevice[];
  syncManager: SyncManager;
}

const Dashboard: React.FC<DashboardProps> = ({
  products,
  setProducts,
  categories,
  setCategories,
  dailySales,
  dailySummaries,
  currentView,
  setCurrentView,
  addSale,
  addScannedProducts,
  finalizeDayWithSummary,
  onLogout,
  currentDevice,
  connectedDevices,
  syncManager,
}) => {
  const handleProductsScanned = (products: Product[]) => {
    addScannedProducts(products);
    setCurrentView('pos'); // Volver a la vista de ventas después del escaneo
  };

  const handleProductAdd = (product: Product) => {
    const updatedProducts = [...products, product];
    setProducts(updatedProducts);
    localStorage.setItem('pos-products', JSON.stringify(updatedProducts));
    
    // Sincronizar con otros dispositivos
    if (currentDevice) {
      syncManager.broadcast({
        type: 'PRODUCT_ADDED',
        data: product,
        deviceInfo: currentDevice,
        timestamp: new Date().toISOString()
      });
    }
  };

  const handleProductsDelete = (productIds: string[]) => {
    const updatedProducts = products.filter(product => !productIds.includes(product.id));
    setProducts(updatedProducts);
    localStorage.setItem('pos-products', JSON.stringify(updatedProducts));
    
    // Sincronizar con otros dispositivos
    if (currentDevice) {
      syncManager.broadcast({
        type: 'PRODUCT_DELETED',
        data: productIds,
        deviceInfo: currentDevice,
        timestamp: new Date().toISOString()
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm shadow-lg border-b border-blue-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-20">
            <div className="flex items-center">
              <div className="flex items-center gap-3">
                <div className="p-1.5 sm:p-2 bg-gradient-to-br from-blue-700 to-blue-800 rounded-lg">
                  <Store className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-base sm:text-xl font-bold text-blue-900">
                    SMS
                  </h1>
                  <p className="text-xs text-blue-600 hidden sm:block font-medium">Sistema de Gestión Comercial</p>
                </div>
              </div>
            </div>
            
            <nav className="flex gap-1 sm:gap-2">
              <button
                onClick={() => setCurrentView('pos')}
                className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                  currentView === 'pos'
                    ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                    : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                }`}
              >
                <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                Ventas
              </button>
              <button
                onClick={() => setCurrentView('scanner')}
                className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                  currentView === 'scanner'
                    ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                    : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                }`}
              >
                <Scan className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                Escaneo
              </button>
              <button
                onClick={() => setCurrentView('calendar')}
                className={`px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base ${
                  currentView === 'calendar'
                    ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg'
                    : 'text-blue-700 hover:text-blue-900 hover:bg-blue-100'
                }`}
              >
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                Calendario
              </button>
            </nav>
            
            <div className="flex items-center gap-2">
              {currentDevice && (
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-blue-600 font-medium">{currentDevice.name}</p>
                </div>
              )}
              <button
                onClick={onLogout}
                className="p-1.5 sm:p-3 text-blue-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                title="Cerrar sesión"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Contenido principal */}
          <div className="lg:col-span-3">
            {currentView === 'pos' && (
              <PointOfSale
                products={products}
                setProducts={setProducts}
                categories={categories}
                setCategories={setCategories}
                dailySales={dailySales}
                addSale={addSale}
                finalizeDayWithSummary={finalizeDayWithSummary}
                onProductAdd={handleProductAdd}
                onProductsDelete={handleProductsDelete}
              />
            )}
            
            {currentView === 'scanner' && (
              <ScannerView
                onProductsScanned={handleProductsScanned}
                categories={categories}
              />
            )}
            
            {currentView === 'calendar' && (
              <CalendarView dailySummaries={dailySummaries} />
            )}
          </div>
          
          {/* Panel lateral - Dispositivos conectados */}
          <div className="lg:col-span-1">
            <ConnectedDevices
              devices={connectedDevices}
              currentDeviceName={currentDevice?.name || 'Dispositivo actual'}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;