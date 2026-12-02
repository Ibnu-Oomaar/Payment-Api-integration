# React + TypeScript + Vite

## PayTest Admin

The public landing page remains at `/`. The private admin workspace is available at `/admin` and `/admin/login`; it uses the existing backend session cookie and API.

Set `VITE_API_URL` to the backend API base URL (including `/api`) when it differs from `http://localhost:6060/api`. The backend must allow the frontend's origin via its `FRONTEND_ORIGIN` environment variable. For local Vite development the default is `http://localhost:5173`; configure a comma-separated list when serving the frontend from multiple origins.

Analytics are calculated from the authenticated payment records returned by the backend. Currency totals are kept separate, and no demo transactions are shown.

Product catalog and checkout metadata is stored in the Prisma database. Apply the new additive product/purchase migration with the backend's migration workflow, then regenerate the Prisma client before deploying the updated API.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
