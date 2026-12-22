import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, it } from 'node:test';

const root = new URL('..', import.meta.url);

const readJson = (path) =>
  JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const exists = (path) => existsSync(new URL(path, root));

describe('sanbal.me site content contract', () => {
  const loadContent = () => readJson('src/data/apps.json');

  it('keeps the configured portfolio apps', () => {
    const content = loadContent();
    const slugs = content.apps.map((app) => app.slug).sort();

    assert.deepEqual(slugs, ['frep', 'not-todo', 'picmory', 'seureuk', 'voltipop', 'walk-bingo']);
  });

  it('includes the individual artwork layers used on both home pages', () => {
    for (const [slug, names] of Object.entries({
      seureuk: [1, 3, 5].flatMap(n => [`screenshot_${n}-660`, `screenshot_${n}-en-660`]),
      picmory: [3, 4, 5, 6].map(n => `screenshot_${n}-660`),
      frep: ['catalog', 'timetable', 'playlist'],
      'walk-bingo': ['walker'],
      voltipop: ['emblem', 'orange', 'melon'],
    })) {
      for (const name of names) {
        const path = `public/assets/apps/${slug}/${name}.webp`;
        assert.ok(exists(path), path);
      }
    }
  });

  it('provides studio contact links for the home and contact pages', () => {
    const content = loadContent();

    assert.equal(content.studio.name, 'sanbal.me');
    assert.equal(content.studio.email, 'contact@sanbal.me');
    assert.deepEqual(content.studio.links, {
      threads: 'https://www.threads.com/@sanbal.me',
      instagram: 'https://www.instagram.com/sanbal.me',
      x: 'https://x.com/dev_ksanbal',
    });
  });

  it('ships matching English content and current store galleries', () => {
    const copy = readJson('src/data/en.json');
    const { apps } = loadContent();
    for (const app of apps) {
      const en = copy[app.slug];
      assert.ok(en.name && en.tagline && en.summary);
      if (en.localizedScreenshots) {
        assert.ok(en.alts.length > 0);
        en.alts.forEach((alt, i) => {
          assert.ok(alt);
          assert.ok(exists('public' + app.screenshots[i].src.replace('.png', '-en.png')));
        });
      } else {
        assert.equal(en.alts.length, app.screenshots.length);
      }
      const kinds = ['detail', 'support', 'privacy'];
      if (app.termsUrl) kinds.push('terms');
      for (const kind of kinds) {
        for (const suffix of ['', '.en']) {
          const file = `src/content/apps/${app.slug}/${kind}${suffix}.mdx`;
          const text = readFileSync(new URL(file, root), 'utf8');
          assert.doesNotMatch(text, /@(gmail\.com|ksanbal\.trade)/, file);
        }
      }
    }
    for (const [slug, count] of Object.entries({ seureuk: 4, frep: 6, 'not-todo': 6, 'walk-bingo': 8, voltipop: 6 })) {
      const app = apps.find(item => item.slug === slug);
      assert.equal(app.status, 'published');
      assert.equal(app.screenshots.length, count);
      if (slug === 'frep') assert.equal(app.appStoreUrl, 'https://apps.apple.com/kr/app/frep/id6791351095');
      if (slug === 'seureuk') {
        assert.equal(copy.seureuk.alts.length, count);
        assert.ok(exists('public/assets/apps/seureuk/cover-en.webp'));
      }
      if (slug === 'voltipop') {
        assert.equal(app.appStoreUrl, 'https://apps.apple.com/kr/app/id6848911944');
        assert.equal(copy.voltipop.alts.length, count);
      }
    }
  });

  it('preserves the requested language path unless explicitly overridden', () => {
    const layout = readFileSync(new URL('src/layouts/SiteLayout.astro', root), 'utf8');
    const script = layout.split('<script is:inline>')[1].split('</script>')[0];
    const visit = (path, languages, saved) => {
      const href = new URL(path, 'https://sanbal.me');
      let destination;
      runInNewContext(script, {
        URL, navigator: { languages },
        document: {
          documentElement: { lang: path.startsWith('/en/') ? 'en' : 'ko' },
          querySelector: () => ({ content: href.pathname }),
        },
        localStorage: {
          getItem: key => key === 'language' && saved,
          setItem: (_, value) => { saved = value; },
        },
        history: { replaceState() {} },
        location: { href, replace: url => { destination = url.pathname + url.search + url.hash; } },
      });
      return { destination, saved };
    };
    assert.equal(visit('/', ['ko-KR', 'en-US']).destination, undefined);
    assert.equal(visit('/contact/?source=web#support', ['en-GB', 'ko']).destination, undefined);
    assert.deepEqual(visit('/contact/?app=seureuk&appLang=ko', ['en'], 'en'), { destination: undefined, saved: 'en' });
    assert.equal(visit('/contact/?app=seureuk&appLang=en', ['ko']).destination, '/en/contact/?app=seureuk&appLang=en');
    assert.equal(visit('/apps/seureuk/', ['ja-JP']).destination, undefined);
    assert.equal(visit('/apps/frep/?lang=en#support', ['ko']).destination, '/en/apps/frep/#support');
    assert.equal(visit('/en/', ['ko']).destination, undefined);
    assert.equal(visit('/', ['ko'], 'en').destination, undefined);
    assert.equal(visit('/', ['en'], 'ko').destination, undefined);
    assert.deepEqual(visit('/?lang=ko', ['en'], 'en'), { destination: undefined, saved: 'ko' });
    assert.equal(visit('/apps/voltipop/privacy/#english', ['ko']).destination, '/en/apps/voltipop/privacy/');
  });

  it('publishes Seureuk privacy controls without unresolved publication values', () => {
    const content = loadContent();
    const seureuk = content.apps.find((app) => app.slug === 'seureuk');
    const privacy = readFileSync(new URL('src/content/apps/seureuk/privacy.mdx', root), 'utf8');

    assert.ok(seureuk);
    assert.equal(seureuk.status, 'published');
    assert.ok(privacy.includes(content.studio.email));
    assert.equal(seureuk.appStoreUrl, 'https://apps.apple.com/kr/app/id6835862875');
    assert.equal(seureuk.googlePlayUrl, '');
    assert.ok(privacy.includes('김현균'));
    assert.match(privacy, /Notion 문의 양식.*필수: 문의 구분, 의견·문의 내용.*선택: 회신 이메일 주소.*스크린샷/);
    assert.match(privacy, /애널리틱스 이벤트 데이터.*2개월/);
    assert.match(privacy, /애널리틱스 사용자 데이터.*14개월.*새 이용 활동/);
    assert.match(privacy, /Firebase Crashlytics.*90일/);
    assert.match(privacy, /Firebase Performance Monitoring.*30일.*60일/);
    assert.match(privacy, /끄기 전에 .*전달된 보고서는 이후 서버로 전송될 수 있습니다/);
    assert.match(privacy, /이를 끄면 앱은 새로운 이용 통계, 오류 보고, 성능 측정 결과를 .* 전달하지 않습니다/);
    assert.match(privacy, /꺼진 선택은 앱을 다시 실행해도 유지.*단축어 이용 통계의 대기 기록도 지우며/);
    assert.ok(privacy.includes('IDFV'));
    assert.ok(!privacy.includes('앱 인스턴스 ID를 새로 만듭니다.'));
    assert.ok(!privacy.includes('<!--'));
    const unresolved = privacy.match(/\[(?:N개월\/N년|사업자명|전화번호|YYYY-MM-DD)\]/g) ?? [];
    assert.deepEqual(unresolved, [], 'Seureuk publication values must be confirmed');
    const english = readFileSync(new URL('src/content/apps/seureuk/privacy.en.mdx', root), 'utf8');
    assert.match(privacy, /스륵 Pro 출시 알림.*이메일 주소.*앱 버전과 언어.*고지 문구 버전.*만료일/);
    assert.match(english, /Seureuk Pro updates.*email address.*app version and language.*notice version.*expiry date/);
    assert.match(privacy, /12개월.*철회/);
    assert.match(english, /12 months.*withdraw consent/);
    for (const policy of [privacy, english]) {
      for (const value of ['dpo@cloudflare.com', 'privacy@resend.com', 'mailto:' + content.studio.email]) {
        assert.ok(policy.includes(value), value);
      }
    }
  });

  it('defines complete metadata and content files for every app', () => {
    const content = loadContent();

    for (const app of content.apps) {
      assert.match(app.slug, /^[a-z0-9-]+$/);
      assert.ok(app.name);
      assert.ok(exists(`public/assets/apps/${app.slug}/cover.webp`), `${app.slug} cover exists`);
      assert.match(app.status, /^(published|comingSoon)$/);
      assert.ok(app.tagline);
      assert.ok(app.summary);
      assert.ok(app.supportUrl);
      assert.equal(app.privacyUrl, `/apps/${app.slug}/privacy/`);
      assert.ok(exists(app.icon.replace(/^\//, 'public/')), `${app.slug} icon exists`);

      for (const screenshot of app.screenshots) {
        assert.ok(screenshot.src);
        assert.ok(screenshot.alt);
        assert.ok(exists(screenshot.src.replace(/^\//, 'public/')), `${screenshot.src} exists`);
      }

      for (const kind of ['detail', 'support', 'privacy']) {
        assert.ok(
          exists(join('src/content/apps', app.slug, `${kind}.mdx`)),
          `${app.slug} ${kind}.mdx exists`,
        );
      }
    }
  });

  it('exposes the static page templates required by the PRD', () => {
    for (const page of [
      'src/pages/apps/[slug].astro',
      'src/pages/apps/[slug]/support.astro',
      'src/pages/apps/[slug]/privacy.astro',
      'src/pages/apps/[slug]/terms.astro',
      'src/pages/contact.astro',
    ]) {
      assert.ok(exists(page), `${page} exists`);
    }
  });

  it('requires a terms document for every configured terms URL', () => {
    const content = loadContent();

    for (const app of content.apps) {
      if (app.termsUrl !== undefined) {
        assert.equal(app.termsUrl, `/apps/${app.slug}/terms/`);
        assert.ok(
          exists(join('src/content/apps', app.slug, 'terms.mdx')),
          `${app.slug} terms.mdx exists`,
        );
      }
    }

    const picmory = content.apps.find((app) => app.slug === 'picmory');

    assert.ok(picmory);
    assert.equal(picmory.termsUrl, '/apps/picmory/terms/');
  });

  it('keeps the finalized Picmory legal clauses and effective date', () => {
    const terms = readFileSync(new URL('src/content/apps/picmory/terms.mdx', root), 'utf8');
    const privacy = readFileSync(new URL('src/content/apps/picmory/privacy.mdx', root), 'utf8');

    assert.ok(terms.includes('② 회사는 탈퇴 즉시 회원의 개인정보와 업로드한 사진을 파기합니다.'));
    assert.ok(privacy.includes('회원 정보 데이터베이스는 대한민국 내 회사 관리 서버에 저장됩니다.'));
    assert.ok(privacy.includes('사진 저장·전송 및 서비스 접속 중계'));
    assert.ok(terms.includes('### 제16조 (가입 자격)'));
    assert.ok(terms.includes('### 제17조 (회원 탈퇴)'));
    assert.ok(terms.includes('10. 이용자간 혹은 이용자와 제3자 상호간의 온라인 및 오프라인상에서'));
    assert.ok(terms.includes('\n11. 픽모리의 서비스에 배너광고'));
    assert.ok(terms.includes('\n14. 이용자가 작성한 정보가'));
    assert.doesNotMatch(terms, /^\d+\. (?:11|12|13|14)\. /m);

    // 확정된 시행일과 배포 횟수·생성 후 최대 보관 기간을 두 문서에 일관되게 유지합니다.
    for (const document of [terms, privacy]) {
      assert.ok(document.includes('최근 14개 이내이면서 생성 후 3년 이내로 보관하는 것을 목표로 합니다. 현재 초과 백업의 자동 삭제는 적용되지 않아 일부 백업이 이 기준을 넘겨 보관될 수 있습니다.'));
      assert.ok(document.includes('2026-11-01'));
      assert.doesNotMatch(document, /\[(?:N|전화번호|[^\]]*확인 필요)\]/);
      assert.ok(!document.includes('2024년 6월 11일'));
      assert.ok(!document.includes('백업 보관 주기'));
      assert.ok(!document.includes('최근 14회 배포분의 백업만 보관'));
      assert.ok(!document.includes('새 백업이 생기면'));
      assert.ok(!document.includes('14일'));
    }
    assert.ok(privacy.includes('② Cloudflare, Inc.(미국 등, Cloudflare 한국 부속서 참조) |'));
    assert.ok(privacy.includes('사진은 주로 아시아·태평양 지역 데이터센터에 저장되며, 전송 과정에서 Cloudflare의 전 세계 네트워크에 일시적으로 캐시될 수 있습니다.'));
    assert.ok(!privacy.includes('미국 등(Cloudflare'));
    assert.ok(!privacy.includes('국내 저장'));
    assert.ok(!privacy.includes('APAC에만 저장'));
    assert.ok(privacy.includes('연락처: Cloudflare, Inc. 개인정보 보호책임자(Data Protection Officer), dpo@cloudflare.com, 101 Townsend St., San Francisco, CA 94107, USA'));
    assert.ok(!privacy.includes('[확인 필요]'));
    assert.ok(!/Singapore|싱가포르/.test(privacy));
    // 개인정보 보호책임자 연락처는 확정된 이메일만 공개합니다.
    assert.ok(privacy.includes('성명: 김현균 / 이메일: contact@sanbal.me'));
    assert.ok(!privacy.includes('전화:'));
    assert.doesNotMatch(privacy, /0\d{1,2}-?\d{3,4}-?\d{4}/);
    // 사용자가 확정한 3년 보관 기간을 유지합니다. 법률 검토와 구현 검증은 별도입니다.
    for (const clause of [
      '다만 동의 및 탈퇴 사실에 관한 분쟁에 대응하고 부정 이용을 방지하기 위해, 아래 최소 기록은 원래 식별자를 알 수 없도록 변환한 상태로 탈퇴일로부터 3년간 보관한 후 파기합니다.\n\n- 보관 항목: 변환된 회원 식별자, 탈퇴 일시, 동의 항목과 동의·거부·철회 일시 및 문구 버전\n- 보관 목적: 동의 여부에 관한 분쟁 대응, 부정 이용 방지\n- 보관 기간: 탈퇴일로부터 3년(민법 제766조의 손해배상청구권 소멸시효 기간 참고)\n\n이 기록은 위 목적 외의 용도로 이용하지 않습니다.',
    ]) {
      assert.ok(privacy.includes(clause));
    }
    assert.ok(!privacy.includes('해당 기록은 회원 탈퇴 시 함께 파기합니다.'));
  });

  it('links Picmory details to the site legal pages', () => {
    const detail = readFileSync(new URL('src/content/apps/picmory/detail.mdx', root), 'utf8');
    assert.ok(detail.includes('[이용약관 보기](https://sanbal.me/apps/picmory/terms/)'));
    assert.ok(detail.includes('[개인정보처리방침 보기](https://sanbal.me/apps/picmory/privacy/)'));
    assert.doesNotMatch(detail, /notion\.(?:site|so)/);
  });

  it('keeps the revised Picmory privacy disclosures', () => {
    const privacy = readFileSync(new URL('src/content/apps/picmory/privacy.mdx', root), 'utf8');

    for (const clause of [
      '단, 관계 법령에 따라 보존해야 하는 경우나 관계 법령 위반에 따른 수사·조사 등이 진행 중인 경우에는 해당 기간 동안만 보관합니다.',
      '| 구글 계정을 연동한 회원가입 | 이용자 고유 식별자, 이메일 주소, 이름(닉네임), 프로필 사진 URL |',
      '| 애플 계정을 연동한 회원가입 | 이용자 고유 식별자, 이메일 주소, 이름(닉네임) |',
      '서비스 이용 과정에서 회원이 업로드한 사진·영상, 푸시 토큰, 만 14세 이상 확인 체크와 동의 기록(일시·문구 버전)이 처리됩니다.\n\n또한, 이용자의 서비스 이용과정에서',
      '## 제4조 (개인정보 처리 위탁)\n\n회사는 서비스 제공을 위해 아래와 같이 개인정보 처리 업무를 위탁합니다. 국외 이전에 관한 사항은 제11조에 따릅니다.\n\n- 수탁자: Google LLC / 위탁업무: 푸시 알림, 오류 분석, 원격 설정, 이용 분석, 광고 제공\n- 수탁자: Cloudflare, Inc. / 위탁업무: 사진 저장·전송 및 서비스 접속 중계',
      '- 동의 철회: 마이페이지 > 회원 탈퇴 (이용 분석·맞춤형 광고 동의는 앱 설정에서 개별 철회)',
      "② 연령은 이용자의 '만 14세 이상' 체크로 확인하며 생년월일을 수집하지 않습니다. 체크 여부와 동의 기록(일시·문구 버전)만 보관합니다. 해당 기록은 회원 탈퇴 후 제8조에 따라 변환된 상태로 3년간 보관한 후 파기합니다.",
      '앱 이용 기록, 회원 식별자(이용 분석 동의 시), 오류 로그',
      '항목: 사진 파일, 서비스 요청 데이터(회원 식별자 등), 접속 IP',
      "③ 국외 이전 거부 방법 및 불이익: 이용 분석과 맞춤형 광고는 앱 설정 또는 iOS '추적 허용' 해제로 거부할 수 있으며 서비스 이용에 불이익이 없습니다. 푸시 알림, 오류 분석, 사진 저장은 서비스 제공에 필요하여 거부하려면 회원 탈퇴가 필요합니다.",
      "앱은 Google AdMob을 통해 광고를 제공하며, 맞춤형 광고는 회원이 동의한 경우에만 제공합니다. iOS는 '추적 허용'을 선택한 경우, Android는 앱의 동의 화면에서 동의한 경우에만 광고 식별자와 앱 이용 기록이 맞춤형 광고에 사용됩니다. 동의하지 않아도 서비스는 똑같이 이용할 수 있으며 맞춤형이 아닌 광고가 표시됩니다. 동의는 앱 설정 또는 기기의 광고·추적 설정에서 언제든지 철회할 수 있습니다.",
      '14. 개인정보 보호책임자',
      '## 제14조 (개인정보 보호책임자)\n\n성명: 김현균 / 이메일: contact@sanbal.me\n\n이 개인정보 처리방침은 시행일로부터 적용됩니다.',
    ]) {
      assert.ok(privacy.includes(clause), `privacy includes ${clause}`);
    }

    for (const removed of ['Notion', '뷰저블', 'Google Analytics Academy', '30일']) {
      assert.ok(!privacy.includes(removed), `privacy excludes ${removed}`);
    }
  });

  it('keeps the revised Picmory terms clauses', () => {
    const terms = readFileSync(new URL('src/content/apps/picmory/terms.mdx', root), 'utf8');

    for (const clause of [
      '픽모리(이하 “회사”)가 제공하는',
      '4. “아이디(ID)”라 함은',
      '1. 회원이 서비스 내에 작성한 텍스트, 사진, 영상 등 정보(이하 “게시물”)에 대한 책임 및 권리는 게시물을 등록한 회원에게 있습니다.',
      '5. 회원이 탈퇴하는 경우 회사는 제17조에 따라 회원이 올린 사진 등 게시물을 지체 없이 파기합니다. 다만 관계 법령에 따라 보존해야 하는 경우는 예외로 합니다.',
      '6. 게시물이 제 3자에 의하여 보관되거나 무단복제 등을 통하여 복제됨으로써 해당 게시물이 삭제되지 않고 재게시된 경우에 대하여 픽모리는 책임을 지지 않습니다.',
      '1. 소셜 로그인 계정에 관한 관리책임은 전적으로 회원에게 있습니다.',
      '2. 회원은 자신의 소셜 로그인 계정을 제3자에게 이용하게 해서는 안 됩니다.',
      '3. 회원이 자신의 소셜 로그인 계정을 도난 당하거나 제3자가 사용하고 있음을 인지한 경우에는 바로 픽모리에 통보하고 픽모리의 안내가 있는 경우에는 그에 따라야 합니다.',
      '11. 음란한 영상을 게시하는 행위',
      '위 1항 각 호 해당 사항에',
      '4. 이용계약이 해지되거나 회원이 탈퇴하는 경우 회사는 제17조 및 개인정보처리방침에 따라 회원의 개인정보와 업로드한 사진을 파기합니다.',
      '5. 제16조 ③에 따라 만 14세 미만으로 확인된 경우에도 계약이 종료됩니다.',
      '### 제17조 (회원 탈퇴)\n\n① 회원은 언제든지 앱에서 탈퇴할 수 있습니다.\n\n② 회사는 탈퇴 즉시 회원의 개인정보와 업로드한 사진을 파기합니다. 다만 관계 법령에 따라 보존해야 하는 경우, 또는 관계 법령 위반에 따른 수사·조사가 진행 중인 경우에는 그 기간 동안 보관 후 파기합니다. 또한 동의 이력과 탈퇴 기록은 개인정보처리방침 제8조에 따라 최소한으로 보관합니다.\n\n③ 백업본은 서비스 복구를 위해 보관합니다. 최근 14개 이내이면서 생성 후 3년 이내로 보관하는 것을 목표로 합니다. 현재 초과 백업의 자동 삭제는 적용되지 않아 일부 백업이 이 기준을 넘겨 보관될 수 있습니다. 백업본은 보관 중 서비스 운영에 사용하지 않습니다.',
      "### 제18조 (광고)\n\n① 서비스에는 Google AdMob을 통한 광고가 표시될 수 있습니다.\n\n② 맞춤형 광고는 회원이 iOS의 '추적 허용' 또는 앱의 동의 화면에서 동의한 경우에만 제공하며, 동의하지 않아도 서비스를 똑같이 이용할 수 있습니다. 이 경우 맞춤형이 아닌 광고가 표시됩니다.\n\n③ 자세한 내용은 개인정보처리방침 제12조에 따릅니다.",
    ]) {
      assert.ok(terms.includes(clause), `terms includes ${clause}`);
    }

    for (const removed of [
      '타인의 문',
      '음란물 및 동영상',
      '이메일과 비밀번호',
      '이메일 및 비밀번호',
      '위 2항 각 호',
    ]) {
      assert.ok(!terms.includes(removed), `terms excludes ${removed}`);
    }

    assert.equal([...terms.matchAll(/“회원”(?:이라|라) 함은/g)].length, 1);
  });

  it('publishes the App Store links', () => {
    const content = loadContent();
    const picmory = content.apps.find((app) => app.slug === 'picmory');
    const walkBingo = content.apps.find((app) => app.slug === 'walk-bingo');

    assert.ok(picmory);
    assert.equal(picmory.appStoreUrl, 'https://apps.apple.com/kr/app/picmory/id6476240673');
    assert.equal(picmory.googlePlayUrl, 'https://play.google.com/store/apps/details?id=com.sanbalstudio.picmory');
    assert.ok(walkBingo);
    assert.equal(walkBingo.status, 'published');
    assert.equal(walkBingo.appStoreUrl, 'https://apps.apple.com/kr/app/산책빙고/id6774197634');
    assert.equal(walkBingo.googlePlayUrl, '');
  });
});
