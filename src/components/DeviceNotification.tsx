import React, { useState, useEffect } from 'react';
import { X, Smartphone, Monitor, Wifi, WifiOff } from 'lucide-react';
import { ConnectedDevice } from '../utils/syncManager';

interface DeviceNotificationProps {
  device: ConnectedDevice;
  isNewConnection: boolean;
  onClose: () => void;
}

const DeviceNotification: React.FC<DeviceNotificationProps> = ({ 
  device, 
  isNewConnection, 
  onClose 
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300);
    }, 5000);

    return () => clearTimeout(timer);
  }, [onClose]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300);
  };

  return (
    <div className={`fixed top-4 right-4 z-50 transform transition-all duration-300 ${
      isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
    }`}>
      <div className="bg-white rounded-lg shadow-2xl border border-blue-200 p-4 max-w-sm">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            {device.deviceInfo.type === 'Mobile' ? (
              <Smartphone className="h-6 w-6 text-blue-600" />
            ) : (
              <Monitor className="h-6 w-6 text-blue-600" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Wifi className="h-4 w-4 text-green-500" />
              <h4 className="text-sm font-semibold text-gray-900">
                {isNewConnection ? 'Nuevo dispositivo conectado' : 'Dispositivo reconectado'}
              </h4>
            </div>
            
            <p className="text-sm text-gray-600 mb-2">
              {device.deviceInfo.name}
            </p>
            
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                {device.deviceInfo.type}
              </span>
              <span>
                {new Date(device.lastSeen).toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
          </div>
          
          <button
            onClick={handleClose}
            className="flex-shrink-0 p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeviceNotification;