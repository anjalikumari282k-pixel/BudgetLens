# Deployment Guide — BudgetLens (Cloudflare Pages)

## 1. Local Verification
```bash
npm install
npm run lint
npm run test
npm run build
npm run preview
```

## 2. Cloudflare Pages Configuration
- **Framework preset**: Vite
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node version**: `20` (set `NODE_VERSION=20` in Cloudflare Pages environment variables if needed)
- **SPA Routing**: Handled automatically by `public/_redirects` (`/* /index.html 200`).
- **Security & Cache Headers**: Configured in `public/_headers`.

## 3. Updating the Synthetic Dataset
```bash
source .venv/bin/activate
python scripts/generate_data.py --seed 42
python scripts/validate_data.py
python scripts/build_browser_data.py
python scripts/generate_excel.py
```
Commit the updated `public/data/` and `public/downloads/` files, then rebuild.

## 4. Troubleshooting & Rollback
- **404 on page refresh**: Verify `dist/_redirects` exists in the build output.
- **Rollback**: In Cloudflare Pages Dashboard → Deployments, select the previous successful deployment and click **Rollback to this deployment**.
