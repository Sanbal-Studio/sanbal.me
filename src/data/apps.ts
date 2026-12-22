import english from './en.json';
import siteContent from './apps.json';

export type AppStatus = 'published' | 'comingSoon';

export interface StudioLinkSet {
  threads: string;
  instagram: string;
  x: string;
}

export interface StudioInfo {
  name: string;
  tagline: string;
  description: string;
  email: string;
  links: StudioLinkSet;
}

export interface AppScreenshot {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface AppInfo {
  slug: string;
  name: string;
  status: AppStatus;
  tagline: string;
  summary: string;
  searchTitle: string;
  supportSummary: string;
  privacySummary: string;
  icon: string;
  screenshots: AppScreenshot[];
  appStoreUrl: string;
  googlePlayUrl: string;
  supportUrl: string;
  privacyUrl: string;
  termsUrl?: string;
}

interface SiteContent {
  studio: StudioInfo;
  apps: AppInfo[];
}

const content = siteContent as SiteContent;

export const studio = content.studio;
export const apps = content.apps;

export function getAppBySlug(slug: string) {
  return apps.find((app) => app.slug === slug);
}

export function locale(url: URL) {
  const en = url.pathname.startsWith('/en/');
  return { en, base: en ? '/en' : '' };
}

export const englishApps = apps.map((app): AppInfo => {
  const translations = english[app.slug as keyof typeof english];
  const { name, tagline, summary, searchTitle, supportSummary, privacySummary, alts } = translations;
  return {
    ...app,
    name, tagline, summary, searchTitle, supportSummary, privacySummary,
    appStoreUrl: app.slug === 'frep' ? app.appStoreUrl : app.appStoreUrl.replace('/kr/app/', '/app/'),
    supportUrl: '/en' + app.supportUrl,
    privacyUrl: '/en' + app.privacyUrl,
    termsUrl: app.termsUrl && '/en' + app.termsUrl,
    screenshots: 'localizedScreenshots' in translations && translations.localizedScreenshots
      ? alts.map((alt, i) => ({ alt, src: app.screenshots[i].src.replace('.png', '-en.png') }))
      : app.screenshots.map((shot, i) => ({ ...shot, alt: alts[i] })),
  };
});

export function mailtoForApp(app: AppInfo, en: boolean) {
  const subject = encodeURIComponent(`[${app.name}] ${en ? 'Support' : '문의'}`);
  const body = encodeURIComponent(en
    ? `I have a question about ${app.name}.\n\nDevice and app version:\nQuestion:`
    : `${app.name} 관련 문의입니다.\n\n사용 중인 기기와 앱 버전:\n문의 내용:`);
  return `mailto:${studio.email}?subject=${subject}&body=${body}`;
}

export function isDownloadAvailable(app: AppInfo) {
  return app.status === 'published' && Boolean(app.appStoreUrl || app.googlePlayUrl);
}
