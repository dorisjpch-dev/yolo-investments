# yolo-investments

App móvil (React Native + Expo) para ver tu cartera y operar a través de la API pública de tu broker. Independiente; no afiliada.

```bash
npm install
npm run tokens      # regenera src/theme/tokens.ts desde design/tokens*.json
npm run typecheck
npm test
npx expo start      # i = iOS, a = Android, w = web
```

- `/design` muestra la galería de componentes en claro y oscuro.
- `src/api/index.ts` es el único punto donde se elige entre datos de demostración y la API real.

## Credenciales de prueba

La app usa datos simulados por defecto. Para ingresar, usa **cualquier usuario no vacío** y **cualquier contraseña de 4+ caracteres**:

| Usuario | Contraseña | Notas |
|---------|-----------|-------|
| `demo@yolo-investments.app` | `demo1234` | Demo recomendada |
| `test` | `1234` | Alternativa simple |
| Cualquier otro | 4+ caracteres | Todo funciona igual |
