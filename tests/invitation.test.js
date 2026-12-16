import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { invitation } from '../src/config.js';
import {
  resolveInvitationState,
  formatTimestampVi,
  getCountdownParts,
  getNextCountdownDelayMs,
} from '../src/ui/format.js';
import { buildIcsContent, buildGoogleCalendarUrl } from '../src/ui/calendar.js';
import {
  DEFAULT_RECIPIENT_LABEL,
  MAX_CUSTOM_MESSAGE_LENGTH,
  MAX_RECIPIENT_LENGTH,
  getCardModel,
  isLocalhostUrl,
  parseInvitationPersonalization,
} from '../src/ui/templates.js';

const ROOT_DIR = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')),
  '..'
);

async function listFilesRecursive(dir) {
  const results = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listFilesRecursive(full)));
    } else {
      results.push(full);
    }
  }
  return results;
}

test('unknown ceremony details do not create a calendar event or contact channel', () => {
  const state = resolveInvitationState({});
  assert.equal(state.hasDate, false);
  assert.equal(state.responseMode, 'compose');
  assert.equal(state.mapsEmbedUrl, '');
  assert.equal(buildIcsContent(state), null);
  assert.equal(buildGoogleCalendarUrl(state), '');
});

test('ceremony dates stay in Vietnam time when a guest is abroad', () => {
  const previousZone = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    const state = resolveInvitationState({ date: '2026-12-20T08:00:00+07:00' });
    assert.equal(state.dateParts.day, '20');
    assert.equal(state.dateParts.month, '12');
    assert.equal(state.dateParts.startTime, '08:00');
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});

test('calendar preserves configured start/end and escapes event text', () => {
  const state = resolveInvitationState({
    name: 'Tên, riêng; của bạn',
    date: '2026-12-20T08:00:00+07:00',
    endDate: '2026-12-20T11:00:00+07:00',
    venue: 'Hội trường A',
  });
  const ics = buildIcsContent(state);
  assert.match(ics, /DTSTART:20261220T010000Z/);
  assert.match(ics, /DTEND:20261220T040000Z/);
  assert.ok(ics.includes('Tên\\, riêng\\; của bạn'));
  const calendar = new URL(buildGoogleCalendarUrl(state));
  assert.equal(calendar.searchParams.get('dates'), '20261220T010000Z/20261220T040000Z');
  assert.ok(!ics.includes('giữ lịch tạm thời'));
  assert.ok(!calendar.searchParams.get('details').includes('giữ lịch tạm thời'));
});

test('calendar falls back to transparent provisional 2h30 hold only when endDate is empty', () => {
  const state = resolveInvitationState({
    name: 'Trần Tuấn Kiệt',
    date: '2026-12-20T09:30:00+07:00',
    endDate: '',
    venue: 'Trung tâm Hội nghị tỉnh Gia Lai',
  });
  assert.equal(state.endDate, null);
  assert.equal(state.dateParts.timeRange, 'Từ 09:30');
  const ics = buildIcsContent(state);
  assert.match(ics, /DTSTART:20261220T023000Z/);
  assert.match(ics, /DTEND:20261220T050000Z/);
  assert.ok(ics.includes('Giờ kết thúc buổi lễ chưa xác định'));
  assert.ok(ics.includes('2h30'));
  assert.ok(ics.includes('giữ lịch tạm thời'));
  assert.ok(ics.includes('không phải giờ kết thúc chính thức'));
});

test('configured invitation resolves Trần Tuấn Kiệt, 09:30 personal appointment, confirmed 11:30 end, official 08:00–11:30 metadata, edited portrait, and verified venue map & embed', () => {
  const previousZone = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    const state = resolveInvitationState(invitation);
    assert.equal(state.hasDate, true);
    assert.equal(state.name, 'Trần Tuấn Kiệt');
    assert.equal(state.school, 'Đại học FPT Quy Nhơn');
    assert.equal(state.major, 'Trí tuệ nhân tạo');
    assert.equal(state.year, '2026');
    assert.equal(state.portrait, '/images/graduate-hero-v5-sash-layout.jpg');
    assert.equal(state.venue, 'Trung tâm Hội nghị tỉnh Gia Lai');
    assert.equal(state.address, '01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai');
    assert.equal(state.email, '');
    assert.equal(state.rsvpUrl, '');
    assert.ok(state.endDate instanceof Date);
    assert.equal(state.officialTimeRange, '08:00 – 11:30');
    assert.equal(state.officialCheckInRange, '06:30 – 07:30');

    assert.equal(state.dateParts.weekday, 'Chủ Nhật');
    assert.equal(state.dateParts.day, '20');
    assert.equal(state.dateParts.month, '12');
    assert.equal(state.dateParts.year, '2026');
    assert.equal(state.dateParts.startTime, '09:30');
    assert.equal(state.dateParts.endTime, '11:30');
    assert.equal(state.dateParts.timeRange, '09:30 – 11:30');
    assert.equal(state.dateParts.fullDate, 'Chủ Nhật, 20/12/2026');
    assert.match(formatTimestampVi('2026-12-14T03:30:00Z'), /10:30, 14\/12\/2026/);

    const mapUrl = new URL(state.mapsUrl);
    assert.equal(mapUrl.origin + mapUrl.pathname, 'https://www.google.com/maps/dir/');
    assert.equal(mapUrl.searchParams.get('api'), '1');
    assert.equal(
      mapUrl.searchParams.get('destination'),
      'Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai'
    );

    const embedUrl = new URL(state.mapsEmbedUrl);
    assert.equal(embedUrl.searchParams.get('output'), 'embed');
    assert.ok(embedUrl.searchParams.get('q').includes('Trung tâm Hội nghị tỉnh Gia Lai'));

    const ics = buildIcsContent(state);
    assert.match(ics, /DTSTART:20261220T023000Z/);
    assert.match(ics, /DTEND:20261220T043000Z/);
    assert.ok(ics.includes('Trần Tuấn Kiệt'));
    assert.ok(ics.includes('09:30 – 11:30'));
    assert.ok(ics.includes('08:00 – 11:30'));
    assert.ok(!ics.includes('giữ lịch tạm thời'));

    const calendar = new URL(buildGoogleCalendarUrl(state));
    assert.equal(calendar.searchParams.get('dates'), '20261220T023000Z/20261220T043000Z');
    assert.ok(calendar.searchParams.get('details').includes('09:30 – 11:30'));
    assert.ok(calendar.searchParams.get('details').includes('08:00 – 11:30'));
    assert.ok(!calendar.searchParams.get('details').includes('giữ lịch tạm thời'));
    assert.equal(
      calendar.searchParams.get('location'),
      'Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai'
    );
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});

test('unsafe RSVP URLs cannot become contact actions', () => {
  const state = resolveInvitationState({ rsvpUrl: 'javascript:alert(1)' });
  assert.equal(state.responseMode, 'compose');
  assert.equal(state.rsvpUrl, '');
});

test('incoming URL personalization parses, whitelists, sanitizes, and caps query parameters safely', () => {
  const defaults = parseInvitationPersonalization('');
  assert.equal(defaults.recipient, DEFAULT_RECIPIENT_LABEL);
  assert.equal(defaults.invitationTo, '');
  assert.equal(defaults.templateId, 'friends');
  assert.equal(defaults.hasExplicitRecipient, false);

  const custom = parseInvitationPersonalization(
    `?to=${encodeURIComponent(`  ${'A'.repeat(160)}\n<script>  `)}&template=invalid&message=${encodeURIComponent('B'.repeat(700))}`
  );
  assert.equal(custom.templateId, 'friends');
  assert.equal(custom.hasExplicitRecipient, true);
  assert.equal(custom.invitationTo.length, MAX_RECIPIENT_LENGTH);
  assert.equal(custom.customMessage.length, MAX_CUSTOM_MESSAGE_LENGTH);
  assert.ok(!custom.invitationTo.includes('\n'));

  const formal = parseInvitationPersonalization('?to=Thầy+Minh&template=formal');
  assert.equal(formal.templateId, 'formal');
  assert.equal(formal.template.salutation, 'Kính gửi');
  assert.equal(formal.recipient, 'Thầy Minh');

  const family = parseInvitationPersonalization('?to=Cô+Lan&template=family');
  assert.equal(family.templateId, 'family');
  assert.equal(family.template.salutation, 'Kính mời');

  const state = resolveInvitationState(invitation);
  const model = getCardModel(state, formal);
  assert.equal(model.salutation, 'Kính gửi');
  assert.equal(model.recipient, 'Thầy Minh');
  assert.equal(model.hostName, 'Trần Tuấn Kiệt');
});

test('localhost URL detection remains honest for share hints', () => {
  assert.equal(isLocalhostUrl('http://localhost:5173/'), true);
  assert.equal(isLocalhostUrl('http://127.0.0.1:5173/'), true);
  assert.equal(isLocalhostUrl('https://kiet-graduation.example/'), false);
});

test('live countdown derives seconds from fixed GMT+7 target and handles subsecond, zero, and past boundaries', () => {
  const target = new Date('2026-12-20T09:30:00+07:00');

  const multiDay = getCountdownParts(target, new Date('2026-12-14T19:41:12+07:00'));
  assert.deepEqual(multiDay, {
    isPast: false,
    days: 5,
    hours: 13,
    minutes: 48,
    seconds: 48,
  });

  // Positive subsecond before target must NOT trigger started state prematurely
  const subsecond = getCountdownParts(target, target.getTime() - 250);
  assert.deepEqual(subsecond, {
    isPast: false,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 1,
  });
  assert.equal(getNextCountdownDelayMs(target, target.getTime() - 250), 270);

  // Exact integer second alignment
  assert.equal(getNextCountdownDelayMs(target, target.getTime() - 2000), 1020);
  assert.equal(getNextCountdownDelayMs(target, target.getTime() - 1350), 370);

  // Exact zero and past timestamps clamp to 0 and report started
  assert.deepEqual(getCountdownParts(target, target.getTime()), {
    isPast: true,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  assert.equal(getNextCountdownDelayMs(target, target.getTime()), null);

  assert.deepEqual(getCountdownParts(target, target.getTime() + 5000), {
    isPast: true,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  assert.equal(getNextCountdownDelayMs(target, target.getTime() + 5000), null);
});

test('visible invitation markup enforces editorial refresh, removes Lưu ý khung giờ notice and tech-stage remnants, hides redundant calendar footnote when endDate is known, and aligns with official FPT programme', async () => {
  const [html, css, mainSource] = await Promise.all([
    fs.readFile(new URL('../index.html', import.meta.url), 'utf8'),
    fs.readFile(new URL('../src/style.css', import.meta.url), 'utf8'),
    fs.readFile(new URL('../src/main.js', import.meta.url), 'utf8'),
  ]);
  assert.ok(!/học\s*vị/i.test(html), 'index.html must not contain Học vị');
  assert.ok(!/khai mạc/i.test(html), '09:30 must not be mislabeled as Khai mạc');
  assert.ok(!/#102c28/i.test(html) && !/#102c28/i.test(css), 'Forest green #102C28 must stay superseded');
  assert.ok(/--font-display\s*:/i.test(css) && /--font-sans\s*:/i.test(css), 'Bold Vietnamese display and sans typography tokens should remain defined');

  // Requested removal of highlighted Lưu ý khung giờ notice and orphan CSS
  assert.ok(!/Lưu ý khung giờ/i.test(html), 'Highlighted Lưu ý khung giờ notice must be removed');
  assert.ok(
    !/ticket-official-note|official-ceremony-note|official-note-badge/i.test(html) &&
      !/ticket-official-note|official-ceremony-note|official-note-badge/i.test(css),
    'Notice markup and orphan CSS for official-ceremony-note / ticket-official-note must be removed'
  );
  assert.ok(
    !/stage-grid-backdrop|stage-light-trails|hero-ceremony-lockup/i.test(html) &&
      !/stage-grid-backdrop|stage-light-trails|hero-ceremony-lockup/i.test(css),
    'Old neon tech-stage backdrop and lockup must be removed'
  );

  // Known endDate hides redundant calendar footnote while retaining provisional fallback copy for unknown endDate
  assert.match(
    html,
    /<p[^>]*id="calendar-footnote"[^>]*\bhidden\b[^>]*><\/p>/,
    'Calendar footnote should stay hidden by default when endDate is confirmed'
  );
  assert.ok(
    mainSource.includes('if (state.endDate)') &&
      mainSource.includes('calendarFootnote.hidden = true;') &&
      mainSource.includes('Khung tạm 2 giờ 30 phút (giờ kết thúc mở).'),
    'src/main.js must hide calendar footnote when endDate is known and retain provisional fallback copy when unknown'
  );

  // Single non-duplicated quick-meta strip and non-display:none map fallback handling
  assert.equal(
    (html.match(/id="hero-quick-meta"/g) || []).length,
    1,
    'Hero quick-meta strip must appear once without duplicated content'
  );
  assert.ok(
    !/frame\.hidden\s*=\s*true/.test(mainSource),
    'setupVenueMap must not collapse the map iframe with display:none (frame.hidden = true)'
  );

  assert.ok(html.includes('Tân cử nhân'));
  assert.ok(html.includes('Trần Tuấn Kiệt'));
  assert.match(html, /chương trình/i);
  assert.ok(html.includes('06:30 – 07:30'));
  assert.ok(html.includes('08:00 – 09:20'));
  assert.ok(html.includes('09:20 – 11:20'));
  assert.ok(html.includes('11:20 – 11:30'));
  assert.match(html, /check-in quý phụ huynh/i);
  assert.match(html, /phiên lễ chính thức/i);
  assert.match(html, /nghi thức trao bằng tốt nghiệp/i);
  assert.match(html, /tung mũ cử nhân/i);
  assert.ok(html.includes('Nghi thức Tri ân Thầy Cô và Gia đình'));
});

test('simplified invitation removes composer/RSVP/export/API UI, retargets CTAs cleanly, preserves valid anchors, uses approved hero v5 sash-layout portrait, and removes 3D', async () => {
  const [html, mainSource, cssSource, pkgRaw] = await Promise.all([
    fs.readFile(path.join(ROOT_DIR, 'index.html'), 'utf8'),
    fs.readFile(path.join(ROOT_DIR, 'src', 'main.js'), 'utf8'),
    fs.readFile(path.join(ROOT_DIR, 'src', 'style.css'), 'utf8'),
    fs.readFile(path.join(ROOT_DIR, 'package.json'), 'utf8'),
  ]);
  const pkg = JSON.parse(pkgRaw);

  // Approved hero v5 sash-layout portrait wired with natural dimensions & original portrait preserved
  assert.match(
    html,
    /id="hero-portrait-img"[^>]*src="\/images\/graduate-hero-v5-sash-layout\.jpg"[^>]*width="1024"[^>]*height="1536"/s
  );
  const [heroV5Stat, originalPortraitStat] = await Promise.all([
    fs.stat(path.join(ROOT_DIR, 'public', 'images', 'graduate-hero-v5-sash-layout.jpg')),
    fs.stat(path.join(ROOT_DIR, 'public', 'images', 'graduate.jpg')),
  ]);
  assert.ok(heroV5Stat.isFile() && heroV5Stat.size > 0);
  assert.ok(originalPortraitStat.isFile() && originalPortraitStat.size > 0);

  // Zero CSS filters or warping transforms on hero portrait
  const portraitBlock = cssSource.match(/\.hero-portrait-img\s*\{[^}]*\}/g) || [];
  assert.ok(portraitBlock.length >= 1);
  for (const rule of portraitBlock) {
    assert.ok(!/\bfilter\s*:/i.test(rule), 'Hero portrait must not apply CSS filters');
    assert.ok(!/\btransform\s*:/i.test(rule), 'Hero portrait must not apply warping/zoom transforms');
  }

  // Surviving core invitation controls & retargeted CTAs
  assert.ok(html.includes('20.12.2026'));
  assert.ok(html.includes('09:30'));
  assert.ok(html.includes('id="envelope-close-btn"'));
  assert.ok(html.includes('id="detail-map-link"'));
  assert.ok(html.includes('id="hero-programme-btn"'));
  assert.ok(html.includes('id="hero-calendar-btn"'));
  assert.ok(html.includes('id="hero-venue-btn"'));
  assert.ok(html.includes('id="hero-share-btn"'));
  assert.ok(html.includes('id="share-dialog"'));
  assert.ok(html.includes('id="venue-map-frame"'));
  assert.ok(html.includes('id="countdown-grid"'));

  // Complete removal of composer, creator/export entrypoints, compose=1, RSVP, receipt, and manual-reply UI
  for (const forbidden of [
    'composer-dialog',
    'hero-composer-btn',
    'footer-composer-btn',
    'hero-download-card-btn',
    'share-dialog-download-png',
    'Tạo thiệp riêng',
    'Lưu ảnh (.png)',
    'Tải ảnh (.png)',
    'id="rsvp"',
    'href="#rsvp"',
    'nav-rsvp-link',
    'hero-rsvp-btn',
    'rsvp-form',
    'rsvp-saved-card',
    'preview-dialog',
    'Xác nhận tham dự',
    'Gửi xác nhận',
    'Xem trước hồi âm',
    'Chị Trúc My',
  ]) {
    assert.ok(!html.includes(forbidden), `index.html must not contain removed UI: ${forbidden}`);
  }

  assert.ok(
    !/composer|rsvp|\/api\/|preview-dialog|compose|horizontalCard|downloadInvitationCard/i.test(mainSource),
    'src/main.js must not contain composer, RSVP, compose=1, or frontend /api/* calls'
  );

  // Zero frontend /api/ calls anywhere in src/
  const srcFiles = await listFilesRecursive(path.join(ROOT_DIR, 'src'));
  for (const srcFile of srcFiles) {
    const content = await fs.readFile(srcFile, 'utf8');
    if (srcFile.endsWith('.js')) {
      assert.ok(
        !/fetch\s*\(\s*['"`]\/api\//i.test(content),
        `Frontend source ${path.basename(srcFile)} must not call /api/* endpoints`
      );
    }
  }

  // Every in-page anchor href="#..." in index.html must target an existing id="..."
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const hashLinks = [...html.matchAll(/\bhref="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hashLinks.length > 0);
  for (const targetId of hashLinks) {
    assert.ok(ids.has(targetId), `Broken in-page anchor href="#${targetId}" in index.html`);
  }

  // Zero 3D markup, copy, CSS, runtime imports, or Three.js dependencies
  assert.ok(!/viewer-3d|btn-open-3d-viewer|graduate-canvas-host|Tượng chân dung 3D|Tượng 3D|\.glb/i.test(html));
  assert.ok(!/portrait-3d-trigger|viewer-stage-viewport|stage-canvas-host|modal-dialog-viewer|stage-view-strip|stage-toolbar/i.test(cssSource));
  assert.ok(!/figure\.js|figure-settings|viewer-dialog|from\s+['"]three['"]|\.glb/i.test(mainSource));
  assert.equal(pkg.dependencies?.three, undefined);
  assert.equal(pkg.devDependencies?.three, undefined);

  const publicFiles = await listFilesRecursive(path.join(ROOT_DIR, 'public'));
  assert.ok(
    !srcFiles.some((f) => /[\\/](figure|viewer-dialog)/i.test(f)),
    'Active src/ must not retain 3D figure or viewer-dialog modules'
  );
  assert.ok(
    !publicFiles.some((f) => /\.glb$/i.test(f) || /[\\/]models[\\/]/i.test(f)),
    'Active public/ must not distribute .glb or models/ files'
  );
});

test('production dist/ bundle contains zero 3D, composer, RSVP, or frontend /api/* calls when built', async () => {
  const distDir = path.join(ROOT_DIR, 'dist');
  const distFiles = await listFilesRecursive(distDir);
  if (distFiles.length === 0) {
    return;
  }

  assert.ok(
    !distFiles.some((f) => /\.glb$/i.test(f) || /[\\/]models[\\/]/i.test(f)),
    'dist/ must not contain any .glb or models/ files'
  );

  const jsFiles = distFiles.filter((f) => f.endsWith('.js'));
  assert.ok(jsFiles.length >= 1, 'Expected at least one JS bundle in dist/');
  for (const jsFile of jsFiles) {
    const content = await fs.readFile(jsFile, 'utf8');
    assert.ok(
      !/GLTFLoader|WebGLRenderer|RoomEnvironment|graduate-v3\.glb|graduate-figure\.glb|viewer-3d-dialog/i.test(
        content
      ),
      `Production bundle ${path.basename(jsFile)} must not contain Three.js or 3D references`
    );
    assert.ok(
      !/\/api\/rsvp|\/api\/health|composer-dialog|rsvp-form|Tạo thiệp riêng|Xác nhận tham dự/i.test(
        content
      ),
      `Production bundle ${path.basename(jsFile)} must not contain removed composer or RSVP code`
    );
  }
});
