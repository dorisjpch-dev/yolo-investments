// Textos propios de yolo-investments (borrador). Deben ser revisados por un abogado antes de publicar la app.
export interface LegalDoc {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}

export const LEGAL: Record<string, LegalDoc> = {
  terminos: {
    title: 'Términos de uso',
    updated: 'Borrador · noviembre de 2026',
    sections: [
      { heading: 'Qué es yolo-investments', body: 'yolo-investments es una aplicación independiente que te permite ver tu cuenta y enviar órdenes a tu broker usando su API pública. yolo-investments no es un agente de bolsa, no recibe ni custodia tu dinero ni tus valores, y no está afiliada a ningún broker.' },
      { heading: 'Tu cuenta', body: 'Para usar yolo-investments necesitás una cuenta activa en tu broker. Ingresás con tus propias credenciales y operás sobre tu propia cuenta. Vos sos responsable de cuidarlas y de las órdenes que envíes.' },
      { heading: 'Operaciones', body: 'Las órdenes las recibe, procesa y liquida tu broker. Los precios, costos y plazos que mostramos son estimaciones y pueden diferir al ejecutarse. Invertir implica riesgo, incluida la pérdida del capital.' },
      { heading: 'Sin asesoramiento', body: 'Nada en la app es una recomendación de inversión. Las ideas, rendimientos pasados y gráficos son informativos y no garantizan resultados futuros.' },
      { heading: 'Disponibilidad', body: 'La app depende de servicios de terceros. Puede haber demoras, errores o interrupciones que no controlamos.' },
      { heading: 'Cambios', body: 'Podemos actualizar estos términos. Si los cambios son importantes, te lo vamos a avisar dentro de la app.' },
    ],
  },
  privacidad: {
    title: 'Política de privacidad',
    updated: 'Borrador · noviembre de 2026',
    sections: [
      { heading: 'Lo que guardamos', body: 'Tu sesión se guarda cifrada en el almacenamiento seguro de tu teléfono (Keychain en iOS, Keystore en Android). Tus preferencias y un caché de precios quedan solo en tu dispositivo.' },
      { heading: 'Lo que no hacemos', body: 'No guardamos tu contraseña, no enviamos tus saldos, tenencias ni operaciones a nuestros servidores y no vendemos datos. yolo-investments no usa publicidad ni rastreadores de terceros.' },
      { heading: 'Con quién hablamos', body: 'La app se comunica directamente con la API de tu broker. Lo que ese servicio haga con tus datos se rige por su propia política de privacidad.' },
      { heading: 'Tu control', body: 'Cerrar sesión borra tus credenciales y el caché del dispositivo. Podés ocultar tus montos con el ícono del ojo y la app pide tu huella o rostro para confirmar operaciones.' },
      { heading: 'Contacto', body: 'Para consultas sobre privacidad vas a encontrar un correo de contacto en la ficha de la tienda de aplicaciones.' },
    ],
  },
};
