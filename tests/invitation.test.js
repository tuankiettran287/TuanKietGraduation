import test from 'node:test';
import assert from 'node:assert/strict';
import { invitation } from '../src/config.js';
import { resolveInvitationState } from '../src/ui/format.js';
import { buildIcsContent, buildGoogleCalendarUrl } from '../src/ui/calendar.js';
import { composeReplyDocument } from '../src/ui/reply.js';

test('unknown ceremony details do not create a calendar event or contact channel', () => {
  const state = resolveInvitationState({});
  assert.equal(state.hasDate, false);
  assert.equal(state.responseMode, 'compose');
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

test('configured 09:30 ceremony resolves Vietnam time, verified venue map, and provisional 2h30 calendar note', () => {
  const previousZone = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    const state = resolveInvitationState(invitation);
    assert.equal(state.hasDate, true);
    assert.equal(state.school, 'Đại học FPT Quy Nhơn');
    assert.equal(state.major, 'Trí tuệ nhân tạo');
    assert.equal(state.year, '2026');
    assert.equal(state.venue, 'Trung tâm Hội nghị tỉnh Gia Lai');
    assert.equal(state.address, '01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai');
    assert.equal(state.name, '');
    assert.equal(state.email, '');
    assert.equal(state.rsvpUrl, '');
    assert.equal(state.endDate, null);
    assert.equal(state.responseMode, 'compose');

    assert.equal(state.dateParts.weekday, 'Chủ Nhật');
    assert.equal(state.dateParts.day, '20');
    assert.equal(state.dateParts.month, '12');
    assert.equal(state.dateParts.year, '2026');
    assert.equal(state.dateParts.startTime, '09:30');
    assert.equal(state.dateParts.endTime, '');
    assert.equal(state.dateParts.timeRange, 'Từ 09:30');
    assert.equal(state.dateParts.fullDate, 'Chủ Nhật, 20/12/2026');

    const mapUrl = new URL(state.mapsUrl);
    assert.equal(mapUrl.origin + mapUrl.pathname, 'https://www.google.com/maps/dir/');
    assert.equal(mapUrl.searchParams.get('api'), '1');
    assert.equal(
      mapUrl.searchParams.get('destination'),
      'Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai'
    );

    const ics = buildIcsContent(state);
    assert.match(ics, /DTSTART:20261220T023000Z/);
    assert.match(ics, /DTEND:20261220T050000Z/);
    assert.ok(ics.includes('Giờ kết thúc buổi lễ chưa xác định'));
    assert.ok(ics.includes('2h30'));
    assert.ok(ics.includes('giữ lịch tạm thời'));
    assert.ok(ics.includes('không phải giờ kết thúc chính thức'));

    const calendar = new URL(buildGoogleCalendarUrl(state));
    assert.equal(calendar.searchParams.get('dates'), '20261220T023000Z/20261220T050000Z');
    assert.equal(
      calendar.searchParams.get('location'),
      'Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai'
    );
    const details = calendar.searchParams.get('details');
    assert.match(details, /Giờ kết thúc buổi lễ chưa xác định/);
    assert.match(details, /2h30/);
    assert.match(details, /giữ lịch tạm thời/);
    assert.match(details, /không phải giờ kết thúc chính thức/);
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

test('reply export preserves Vietnamese names and personal wishes', () => {
  const reply = composeReplyDocument({
    guestName: '  Nguyễn An  ',
    attendance: 'attending',
    guestsCount: '2',
    message: 'Chúc mừng bạn! Hẹn gặp ở buổi lễ.',
  }, resolveInvitationState({ name: 'Tân cử nhân' }));
  assert.equal(reply.filename, 'hoi-am-tot-nghiep-nguyen-an.txt');
  assert.match(reply.text, /Từ: Nguyễn An/);
  assert.match(reply.text, /2 người/);
  assert.match(reply.text, /Chúc mừng bạn!/);
});
