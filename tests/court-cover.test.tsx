import { test, afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://club.test/',
  pretendToBeVisual: true,
});
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  localStorage: dom.window.localStorage,
  HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node,
  MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
}))
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
const { render, screen, fireEvent, cleanup, act } =
  await import('@testing-library/react');
const { CourtCover } = await import('../src/CourtCover');
const image = (id: string) =>
  document.querySelector<HTMLImageElement>('[data-cover="' + id + '"]');
const current = () =>
  document.querySelector('[data-current=true]')?.getAttribute('data-cover');
const tick = async (ms: number) => act(async () => mock.timers.tick(ms));
beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => {
  cleanup();
  mock.timers.reset();
  localStorage.clear();
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true,
  });
});

test('only one cover loads initially, keeps the previous image until load and wraps without remounting the schedule button', async () => {
  render(<CourtCover motionEnabled weekLabel="Tuần này" />);
  assert.ok(screen.getByText('EasyBadminton'));
  const link = screen.getByRole('button', { name: 'Xem lịch tuần' });
  assert.equal(document.images.length, 1);
  fireEvent.load(image('smash')!);
  let prior = 'smash';
  for (const next of ['bunny', 'panda', 'duck', 'smash']) {
    await tick(5999);
    assert.equal(image(next), null);
    await tick(1);
    assert.ok(image(next));
    assert.equal(current(), prior);
    await tick(9000);
    assert.equal(current(), prior);
    fireEvent.load(image(next)!);
    assert.equal(current(), next);
    fireEvent.transitionEnd(image(prior)!);
    assert.equal(document.images.length, 1);
    prior = next;
  }
  assert.equal(screen.getByRole('button', { name: 'Xem lịch tuần' }), link);
});

test('pause cancels a pending change, survives remount and leaves manual selection available', async () => {
  const view = render(<CourtCover motionEnabled />);
  fireEvent.load(image('smash')!);
  await tick(6000);
  fireEvent.click(screen.getByRole('button', { name: /Tạm dừng/ }));
  assert.equal(image('bunny'), null);
  view.unmount();
  render(<CourtCover motionEnabled />);
  fireEvent.load(image('smash')!);
  await tick(12000);
  assert.equal(image('bunny'), null);
  fireEvent.click(screen.getByRole('button', { name: /Gấu trúc/ }));
  fireEvent.load(image('panda')!);
  assert.equal(current(), 'panda');
  fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/ }));
  await tick(6000);
  assert.ok(image('duck'));
});

test('hidden tabs and reduced effects stop automatic requests, and failed images are skipped', async () => {
  const view = render(<CourtCover motionEnabled={false} />);
  fireEvent.load(image('smash')!);
  await tick(9000);
  assert.equal(image('bunny'), null);
  view.rerender(<CourtCover motionEnabled />);
  function hidden(value: boolean) {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    fireEvent(document, new dom.window.Event('visibilitychange'));
  }
  hidden(true);
  await tick(9000);
  assert.equal(image('bunny'), null);
  hidden(false);
  await tick(6000);
  fireEvent.error(image('bunny')!);
  assert.equal(current(), 'smash');
  assert.equal(screen.queryByRole('button', { name: /Thỏ trắng/ }), null);
  await tick(6000);
  assert.ok(image('panda'));
});

test('failed initial cover falls back even with motion disabled', () => {
  render(<CourtCover motionEnabled={false} />);
  fireEvent.error(image('smash')!);
  fireEvent.load(image('bunny')!);
  assert.equal(current(), 'bunny');
  fireEvent.click(screen.getByRole('button', { name: /Gấu trúc/ }));
  fireEvent.click(screen.getByRole('button', { name: /Vịt vàng/ }));
  assert.equal(image('panda'), null);
  fireEvent.load(image('duck')!);
  assert.equal(current(), 'duck');
});

test('Tết starts with the goat and rotates only festive artwork, including in reduced motion', async () => {
  const view = render(<CourtCover tet motionEnabled weekLabel="Tuần này" />);
  assert.equal(current(), 'tet-goat');
  assert.equal(document.images.length, 1);
  fireEvent.load(image('tet-goat')!);
  await tick(6000);
  fireEvent.load(image('tet-cat')!);
  assert.equal(current(), 'tet-cat');
  view.rerender(<CourtCover tet motionEnabled={false} weekLabel="Tuần này" />);
  await tick(6000);
  assert.equal(current(), 'tet-cat');
  assert.equal(screen.queryByRole('button', { name: /Tạm dừng/ }), null);
  fireEvent.click(screen.getByRole('button', { name: /Dê con/ }));
  fireEvent.load(image('tet-goat')!);
  assert.equal(current(), 'tet-goat');
  assert.ok(screen.getByRole('button', { name: 'Xem lịch tuần' }));
});

test('the theme preference survives reload and restores normal artwork and browser chrome', async () => {
  const { useTetTheme } = await import('../src/Tet');
  const { renderHook } = await import('@testing-library/react');
  const root = document.documentElement;
  const bar = document.createElement('meta');
  bar.name = 'theme-color';
  bar.content = '#091c43';
  document.head.append(bar);
  const first = renderHook(useTetTheme);
  assert.equal(root.dataset.tet, '2027');
  assert.notEqual(bar.content, '#091c43');
  act(() => first.result.current[1]());
  assert.equal(root.dataset.tet, undefined);
  assert.equal(bar.content, '#091c43');
  first.unmount();
  const next = renderHook(useTetTheme);
  assert.equal(next.result.current[0], false);
  act(() => next.result.current[1]());
  assert.equal(root.dataset.tet, '2027');
  next.unmount();
  assert.equal(root.dataset.tet, undefined);
  bar.remove();
});
