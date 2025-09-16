export interface DeviceInfo {
  id: string;
  name: string;
  type: 'PC' | 'Mobile';
  browser: string;
  os: string;
  timestamp: string;
}

export const getDeviceInfo = (): DeviceInfo => {
  const userAgent = navigator.userAgent;
  const platform = navigator.platform;
  
  // Detectar tipo de dispositivo
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  const deviceType: 'PC' | 'Mobile' = isMobile ? 'Mobile' : 'PC';
  
  // Detectar navegador
  let browser = 'Unknown';
  if (userAgent.includes('Chrome')) browser = 'Chrome';
  else if (userAgent.includes('Firefox')) browser = 'Firefox';
  else if (userAgent.includes('Safari')) browser = 'Safari';
  else if (userAgent.includes('Edge')) browser = 'Edge';
  
  // Detectar sistema operativo
  let os = 'Unknown';
  if (userAgent.includes('Windows')) os = 'Windows';
  else if (userAgent.includes('Mac')) os = 'macOS';
  else if (userAgent.includes('Linux')) os = 'Linux';
  else if (userAgent.includes('Android')) os = 'Android';
  else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';
  
  // Generar nombre del dispositivo
  const deviceName = `${deviceType === 'Mobile' ? '📱' : '💻'} ${os} - ${browser}`;
  
  // Generar ID único para este dispositivo
  let deviceId = localStorage.getItem('device-id');
  if (!deviceId) {
    deviceId = `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('device-id', deviceId);
  }
  
  return {
    id: deviceId,
    name: deviceName,
    type: deviceType,
    browser,
    os,
    timestamp: new Date().toISOString()
  };
};

export const showDeviceNotification = (deviceInfo: DeviceInfo, isNewConnection: boolean = false) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    const title = isNewConnection ? 'Nuevo dispositivo conectado' : 'Dispositivo reconectado';
    const body = `${deviceInfo.name} se ha ${isNewConnection ? 'conectado' : 'reconectado'} al sistema`;
    
    new Notification(title, {
      body,
      icon: deviceInfo.type === 'Mobile' ? '📱' : '💻',
      tag: 'device-connection'
    });
  }
};

export const requestNotificationPermission = async () => {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
};