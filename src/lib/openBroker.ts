import * as WebBrowser from 'expo-web-browser';

/** Abre una página del broker dentro de la app: el usuario vuelve a yolo-investments al cerrarla, sin salir al navegador. */
export const openBroker = (url: string) => WebBrowser.openBrowserAsync(url, { showTitle: true });
