import type { APIRoute } from 'astro';
import { apps, isDownloadAvailable } from '../../data/apps';

export const GET: APIRoute = ({ site }) =>
  Response.json({
    apps: apps.filter(isDownloadAvailable).map((app) => ({
      slug: app.slug,
      name: app.name,
      detailUrl: new URL(`/apps/${app.slug}/`, site).href,
      supportUrl: new URL(app.supportUrl, site).href,
      privacyUrl: new URL(app.privacyUrl, site).href,
      english: {
        detailUrl: new URL(`/en/apps/${app.slug}/`, site).href,
        supportUrl: new URL('/en' + app.supportUrl, site).href,
        privacyUrl: new URL('/en' + app.privacyUrl, site).href,
      },
      iconUrl: new URL(app.icon, site).href,
      appstoreUrl: app.appStoreUrl,
      playstoreUrl: app.googlePlayUrl,
    })),
  });
