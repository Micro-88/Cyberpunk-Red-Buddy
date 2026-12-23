# Deployment Guide (GitHub Pages & Map Tiler)

Cyberpunk RED Buddy deploys as a static SPA on **GitHub Pages**, paired with your hosted **Supabase** project and an optional **GitHub Actions Deep Zoom tile worker**.

---

## 1. Configure Vite Base Path

[`vite.config.ts`](../vite.config.ts) sets:

```ts
export default defineConfig({
  base: '/Cyberpunk-Red-Buddy/',
  plugins: [react()],
});
```

- If your fork uses a different repository name (for example `my-cpr-app`), update `base` to `'/my-cpr-app/'` (or `'/'` if using a custom root domain).

---

## 2. Configure GitHub Repository Secrets

Go to **GitHub Repository → Settings → Secrets and variables → Actions → Repository secrets** and create:

| Secret | Used By | Value |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | `deploy.yml`, `map-tiler.yml` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | `deploy.yml` | Your Supabase public anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | `map-tiler.yml` | Your Supabase `service_role` key (required only if GMs upload custom maps) |

> **Security:** Never add `SUPABASE_SERVICE_ROLE_KEY` to `deploy.yml` or prefix it with `VITE_`. Only `map-tiler.yml` uses it on the server runner to upload `.webp` tiles into `map-tiles`.

---

## 3. Enable GitHub Pages

1. Open **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` (or trigger **Actions → Deploy to GitHub Pages → Run workflow**).

[`deploy.yml`](../.github/workflows/deploy.yml) runs `pnpm install --frozen-lockfile`, builds with `pnpm run build`, uploads `./dist`, and publishes to GitHub Pages.

---

## 4. Production Supabase Checklist

- Update **Supabase Authentication → URL Configuration**:
  - **Site URL:** `https://<username>.github.io/<repo-name>/`
  - **Redirect URLs:** `https://<username>.github.io/<repo-name>/**`
- Run `pnpm run seed:night-city-map` against your production Supabase project if not already seeded.
- Deploy `process-campaign-map` with `--no-verify-jwt` and configure `GITHUB_PAT`, `GITHUB_REPOSITORY`, and `GITHUB_REF` secrets (see [`docs/SUPABASE_SETUP.md`](./SUPABASE_SETUP.md)).
