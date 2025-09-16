import { DeviceInfo } from './deviceDetection';
import { Sale, Product, Category } from '../types';

export interface SyncData {
  type: 'SALE_ADDED' | 'PRODUCT_ADDED' | 'PRODUCT_DELETED' | 'DAY_FINALIZED' | 'DEVICE_CONNECTED' | 'SCAN_RESULT';
  data: any;
  deviceInfo: DeviceInfo;
  timestamp: string;
}

export interface ConnectedDevice {
  deviceInfo: DeviceInfo;
  lastSeen: string;
  isActive: boolean;
}

class SyncManager {
  private listeners: ((data: SyncData) => void)[] = [];
  private connectedDevices: Map<string, ConnectedDevice> = new Map();
  private currentDevice: DeviceInfo | null = null;
  private syncInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.loadConnectedDevices();
    this.startSyncLoop();
  }

  setCurrentDevice(deviceInfo: DeviceInfo) {
    this.currentDevice = deviceInfo;
    this.updateDeviceStatus(deviceInfo, true);
  }

  private loadConnectedDevices() {
    const saved = localStorage.getItem('connected-devices');
    if (saved) {
      const devices = JSON.parse(saved);
      Object.entries(devices).forEach(([id, device]) => {
        this.connectedDevices.set(id, device as ConnectedDevice);
      });
    }
  }

  private saveConnectedDevices() {
    const devicesObj = Object.fromEntries(this.connectedDevices);
    localStorage.setItem('connected-devices', JSON.stringify(devicesObj));
  }

  private updateDeviceStatus(deviceInfo: DeviceInfo, isActive: boolean) {
    const existing = this.connectedDevices.get(deviceInfo.id);
    const isNewDevice = !existing;

    this.connectedDevices.set(deviceInfo.id, {
      deviceInfo,
      lastSeen: new Date().toISOString(),
      isActive
    });

    this.saveConnectedDevices();

    // Notificar a otros dispositivos sobre la conexión
    if (isActive) {
      this.broadcast({
        type: 'DEVICE_CONNECTED',
        data: { deviceInfo, isNewDevice },
        deviceInfo,
        timestamp: new Date().toISOString()
      });
    }

    return isNewDevice;
  }

  private startSyncLoop() {
    this.syncInterval = setInterval(() => {
      this.checkForUpdates();
      if (this.currentDevice) {
        this.updateDeviceStatus(this.currentDevice, true);
      }
    }, 2000); // Sincronizar cada 2 segundos
  }

  private checkForUpdates() {
    const syncQueue = JSON.parse(localStorage.getItem('sync-queue') || '[]');
    const processedIds = JSON.parse(localStorage.getItem('processed-sync-ids') || '[]');

    syncQueue.forEach((syncData: SyncData & { id: string }) => {
      if (!processedIds.includes(syncData.id) && syncData.deviceInfo.id !== this.currentDevice?.id) {
        this.listeners.forEach(listener => listener(syncData));
        processedIds.push(syncData.id);
      }
    });

    localStorage.setItem('processed-sync-ids', JSON.stringify(processedIds.slice(-100))); // Mantener solo los últimos 100
  }

  broadcast(data: SyncData) {
    const syncQueue = JSON.parse(localStorage.getItem('sync-queue') || '[]');
    const syncItem = {
      ...data,
      id: `sync-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };
    
    syncQueue.push(syncItem);
    
    // Mantener solo los últimos 50 elementos
    if (syncQueue.length > 50) {
      syncQueue.splice(0, syncQueue.length - 50);
    }
    
    localStorage.setItem('sync-queue', JSON.stringify(syncQueue));
  }

  onSync(listener: (data: SyncData) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getConnectedDevices(): ConnectedDevice[] {
    return Array.from(this.connectedDevices.values())
      .filter(device => device.deviceInfo.id !== this.currentDevice?.id);
  }

  disconnect() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    if (this.currentDevice) {
      this.updateDeviceStatus(this.currentDevice, false);
    }
  }
}

export const syncManager = new SyncManager();

export { SyncManager }