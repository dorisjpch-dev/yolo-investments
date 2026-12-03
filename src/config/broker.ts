// Broker con el que se conecta yolo-investments. Es el único lugar con enlaces del broker:
// para usar un broker real o un entorno de pruebas se cambia solo este archivo.
// Los valores actuales son de ejemplo (yolo-investments.com) y no apuntan a un broker real.
export const BROKER = {
  siteUrl: 'https://www.yolo-investments.com', // sitio del broker: ingreso, recuperación de contraseña, retiros
  openAccountUrl: 'https://www.yolo-investments.com/abrir-cuenta', // alta de cuenta
  publicApiUrl: 'https://api.yolo-investments.com', // API pública del broker (todavía no conectada)
} as const;
