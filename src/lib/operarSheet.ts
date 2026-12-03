import { create } from 'zustand';

// Hoja de "Operar": se abre desde la barra inferior y queda sobre el contenido, sin ocultar la barra.
export const useOperarSheet = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
