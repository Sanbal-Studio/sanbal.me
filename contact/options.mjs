export const categories = {
  bug: ['오류 신고', 'Report a bug'],
  idea: ['기능 제안', 'Suggest a feature'],
  help: ['사용 방법', 'How to use the app'],
  billing: ['결제 및 환불', 'Purchases and refunds'],
  privacy: ['개인정보 및 데이터 삭제', 'Privacy and data deletion'],
  other: ['기타 문의', 'Other'],
};
export const notice = 'contact-2026-12-22-buttons';
export const maxBytes = 2 * 1024 * 1024;

export function deviceInfo(params) {
  const version = params.get('version') || '';
  const build = params.get('build') || '';
  const platform = params.get('platform');
  const labels = { ios: 'iOS', android: 'Android', macos: 'macOS', web: 'Web' };
  const valid = value => /^\d{1,8}(?:\.\d{1,8}){0,3}$/.test(value);
  return [Object.hasOwn(labels, platform) && labels[platform], valid(version) && version,
    valid(build) && '(' + build + ')'].filter(Boolean).join(' ');
}
