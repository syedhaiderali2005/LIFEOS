import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = await readFile(new URL('../src/app/page.js', import.meta.url), 'utf8');
const styles = await readFile(new URL('../src/app/globals.css', import.meta.url), 'utf8');

test('login flow includes email OTP verification and resend', () => {
  assert.match(page, /\/auth\/login\/verify-otp/);
  assert.match(page, /\/auth\/login\/resend-otp/);
  assert.match(page, /otpRequired/);
});

test('workspace reminders are derived from user resources', () => {
  assert.match(page, /notificationItems = useMemo/);
  assert.match(page, /lifeos_notifications_read_/);
  assert.match(page, /requestPermission/);
});

test('authentication styles include mobile and reduced-motion fallbacks', () => {
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(styles, /notification-panel/);
});
