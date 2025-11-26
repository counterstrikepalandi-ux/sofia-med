// ============================================================
// Device ID Persistente (Frontend)
// ============================================================

/**
 * Gera um device ID único e persistente para o navegador
 * Armazenado em localStorage para sobreviver a reloads
 */
export function getDeviceId(): string {
  const storageKey = 'device_id';
  
  // Tenta recuperar ID existente
  let deviceId = localStorage.getItem(storageKey);
  
  if (!deviceId) {
    // Gera novo ID único
    deviceId = generateUniqueId();
    
    try {
      localStorage.setItem(storageKey, deviceId);
    } catch (error) {
      console.warn('Não foi possível salvar device ID no localStorage:', error);
    }
  }
  
  return deviceId;
}

/**
 * Gera ID único combinando timestamp + random + fingerprint do navegador
 */
function generateUniqueId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 15);
  const random2 = Math.random().toString(36).substring(2, 15);
  
  // Fingerprint básico do navegador
  const fingerprint = getBrowserFingerprint();
  
  return `${timestamp}-${random}${random2}-${fingerprint}`;
}

/**
 * Gera fingerprint simples do navegador (não é para segurança, apenas unicidade)
 */
function getBrowserFingerprint(): string {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    !!window.sessionStorage,
    !!window.localStorage,
  ];
  
  // Hash simples (não precisa ser criptograficamente seguro)
  const str = components.join('|');
  let hash = 0;
  
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  return Math.abs(hash).toString(36);
}

/**
 * Reseta o device ID (útil para debug ou logout completo)
 */
export function resetDeviceId(): void {
  localStorage.removeItem('device_id');
}

/**
 * Coleta informações adicionais do dispositivo para debug
 */
export function getDeviceInfo() {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    screenResolution: `${screen.width}x${screen.height}`,
    colorDepth: screen.colorDepth,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timezoneOffset: new Date().getTimezoneOffset(),
  };
}
