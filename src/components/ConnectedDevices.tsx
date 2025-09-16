import React from 'react';
import { Smartphone, Monitor, Wifi, WifiOff, Users } from 'lucide-react';
import { ConnectedDevice } from '../utils/syncManager';

interface ConnectedDevicesProps {
  devices: ConnectedDevice[];
  currentDeviceName: string;
}

const ConnectedDevices: React.FC<ConnectedDevicesProps> = ({ devices, currentDeviceName }) => {
  const activeDevices = devices.filter(d => d.isActive);
  const inactiveDevices = devices.filter(d => !d.isActive);

  return (
    <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 border border-blue-200">
      <div className="flex items-center gap-2 mb-4">
        <Users className="h-5 w-5 text-blue-600" />
        <h3 className="text-lg font-bold text-blue-900">Dispositivos Conectados</h3>
      </div>

      {/* Dispositivo actual */}
      <div className="mb-4 p-3 bg-gradient-to-r from-green-50 to-green-100 rounded-lg border border-green-200">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-800">Este dispositivo</span>
          </div>
          <span className="text-sm text-green-700">{currentDeviceName}</span>
        </div>
      </div>

      {/* Dispositivos activos */}
      {activeDevices.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Activos ({activeDevices.length})</h4>
          <div className="space-y-2">
            {activeDevices.map((device) => (
              <div key={device.deviceInfo.id} className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2">
                  {device.deviceInfo.type === 'Mobile' ? (
                    <Smartphone className="h-4 w-4 text-blue-600" />
                  ) : (
                    <Monitor className="h-4 w-4 text-blue-600" />
                  )}
                  <Wifi className="h-3 w-3 text-green-500" />
                </div>
                
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{device.deviceInfo.name}</p>
                  <p className="text-xs text-gray-500">
                    Última actividad: {new Date(device.lastSeen).toLocaleTimeString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                
                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                  En línea
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dispositivos inactivos */}
      {inactiveDevices.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Desconectados ({inactiveDevices.length})</h4>
          <div className="space-y-2">
            {inactiveDevices.map((device) => (
              <div key={device.deviceInfo.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2">
                  {device.deviceInfo.type === 'Mobile' ? (
                    <Smartphone className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Monitor className="h-4 w-4 text-gray-400" />
                  )}
                  <WifiOff className="h-3 w-3 text-gray-400" />
                </div>
                
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{device.deviceInfo.name}</p>
                  <p className="text-xs text-gray-400">
                    Última vez: {new Date(device.lastSeen).toLocaleTimeString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                
                <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">
                  Desconectado
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {devices.length === 0 && (
        <div className="text-center py-6">
          <WifiOff className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-500">No hay otros dispositivos conectados</p>
          <p className="text-xs text-gray-400 mt-1">
            Inicia sesión desde otro dispositivo para sincronizar
          </p>
        </div>
      )}
    </div>
  );
};

export default ConnectedDevices;