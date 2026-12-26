import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';
import type { useClub } from '../src/useClub';
import type { AppPage } from '../src/navigation';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://club.test/',
});
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node,
  MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
})) {
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
}
const dialog = dom.window.HTMLDialogElement.prototype;
dialog.showModal = function () {
  this.open = true;
};
dialog.close = function () {
  this.open = false;
};
const { render, fireEvent, screen, cleanup, within } =
  await import('@testing-library/react');
const { ClubNavigation } = await import('../src/ClubNavigation');
afterEach(cleanup);

function nav(page: AppPage, navigate: (page: AppPage) => void, admin = false) {
  const club = {
    account: admin ? { role: 'admin' } : null,
    user: admin ? { id: 'admin' } : null,
    quickReady: true,
    booking: { notifications: [{ read_at: null }, { read_at: 'yesterday' }] },
  } as ReturnType<typeof useClub>;
  return (
    <ClubNavigation
      club={club}
      page={page}
      navigate={navigate}
      onChoose={() => {}}
      onAccount={() => {}}
      motion
      onMotion={() => {}}
    />
  );
}

test('the EasyBadminton wordmark opens the schedule from another section', () => {
  const visits: AppPage[] = [];
  render(nav('members', (page) => visits.push(page)));
  const brand = screen.getByRole('link', { name: 'EasyBadminton' });
  assert.equal(brand.textContent, 'EasyBadminton');
  assert.equal(brand.getAttribute('href'), '#schedule');
  fireEvent.click(brand);
  assert.deepEqual(visits, ['schedule']);
});

test('navigation lives in the header and exposes the current section and unread count', () => {
  const { rerender } = render(nav('schedule', () => {}));
  const bar = screen.getByRole('banner');
  const tabs = within(bar).getByRole('navigation');
  assert.equal(screen.getAllByRole('navigation').length, 1);
  assert.equal(within(tabs).getAllByRole('button').length, 7);
  assert.equal(
    within(tabs).getByRole('button', { current: 'page' }).textContent,
    'Lịch đánh',
  );
  assert.match(
    within(tabs).getByRole('button', { name: /Phân công/ }).textContent!,
    /1$/,
  );
  assert.equal(screen.queryByText('Lịch sử'), null);
  rerender(nav('history', () => {}, true));
  assert.equal(
    within(tabs).getByRole('button', { current: 'page' }).textContent,
    'Lịch sử',
  );
});

test('the header menu opens every section, closes on selection and offers motion and account controls', () => {
  const visits: AppPage[] = [];
  render(nav('tasks', (page) => visits.push(page)));
  const toggle = screen.getByRole('button', { name: 'Mở menu' });
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  const menu = within(screen.getByRole('dialog'));
  assert.equal(menu.getAllByRole('navigation').length, 1);
  assert.equal(
    menu.getByRole('button', { current: 'page' }).textContent,
    'Việc của tôi',
  );
  assert.ok(menu.getByRole('button', { name: 'Đăng nhập quản trị' }));
  assert.ok(menu.getByRole('button', { name: 'Giảm hiệu ứng' }));
  fireEvent.click(menu.getByRole('button', { name: 'Album đội' }));
  assert.deepEqual(visits, ['album']);
  assert.equal(screen.queryByRole('dialog'), null);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
});

test('the festive envelope opens a personal wish on request, cycles and closes', async () => {
  const { LuckyEnvelope } = await import('../src/Tet');
  render(<LuckyEnvelope name="Lan" />);
  assert.equal(screen.queryByRole('dialog'), null);
  fireEvent.click(screen.getByRole('button', { name: 'Mở lì xì đầu xuân' }));
  const card = within(screen.getByRole('dialog', { name: 'Lì xì đầu xuân' }));
  assert.ok(card.getByText('Gửi Lan,'));
  const title = () => card.getByRole('heading', { level: 3 }).textContent;
  const initial = title();
  fireEvent.click(card.getByRole('button', { name: 'Mở lời chúc khác' }));
  assert.notEqual(title(), initial);
  fireEvent.click(card.getByRole('button', { name: 'Đóng cửa sổ' }));
  assert.equal(screen.queryByRole('dialog'), null);
});
