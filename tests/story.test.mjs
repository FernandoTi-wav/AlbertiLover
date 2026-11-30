import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// Test the real component in a simulated DOM. Network playback and layout are
// intentionally outside these tests; only the user flow and state are verified.
await mkdir('qa', { recursive: true });
await build({ entryPoints: ['src/App.jsx'], outfile: 'qa/App.mjs', bundle: true, format: 'esm', platform: 'node', packages: 'external', loader: { '.css': 'empty' }, define: { 'import.meta.env.BASE_URL': '"/AlbertiLover/"' } });

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost:5173/AlbertiLover/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'HTMLElement', 'Element', 'SVGElement', 'Node', 'EventTarget', 'Event', 'MutationObserver', 'getComputedStyle', 'localStorage', 'location']) {
  Object.defineProperty(globalThis, key, { value: key === 'getComputedStyle' ? dom.window.getComputedStyle.bind(dom.window) : dom.window[key], configurable: true, writable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.innerWidth = 390;
globalThis.innerHeight = 844;
globalThis.devicePixelRatio = 1;
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
globalThis.matchMedia = dom.window.matchMedia = () => ({ matches: true, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
const scrolled = [];
dom.window.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id); };
dom.window.HTMLCanvasElement.prototype.getContext = () => ({ setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {} });
class Observer {
  constructor(callback) { this.callback = callback; this.observed = new Set(); }
  observe(target) { this.observed.add(target); queueMicrotask(() => { if (this.observed.has(target)) this.callback([{ target, isIntersecting: true, intersectionRatio: 1 }], this); }); }
  unobserve(target) { this.observed.delete(target); }
  disconnect() { this.observed.clear(); }
}
globalThis.IntersectionObserver = dom.window.IntersectionObserver = Observer;
const requestedAssets = [];
globalThis.fetch = async url => { requestedAssets.push(new URL(url, location.href).pathname); return { json: async () => ({ src: null }) }; };
class MockAudio {
  src = ''; paused = true; volume = 1;
  handlers = new Map();
  addEventListener(name, handler) { this.handlers.set(name, handler); }
  removeEventListener(name) { this.handlers.delete(name); }
  async play() { this.paused = false; }
  pause() { this.paused = true; this.handlers.get('pause')?.(); }
}
globalThis.Audio = MockAudio;
let playerCount = 0, playCount = 0, pauseCount = 0;
class Player {
  volume = 0;
  constructor(id, options) {
    playerCount++; this.events = options.events;
    this.iframe = document.createElement('iframe');
    document.getElementById(id).appendChild(this.iframe);
    queueMicrotask(() => this.events.onReady({ target: this }));
  }
  getIframe() { return this.iframe; }
  setVolume(volume) { this.volume = volume; }
  getVolume() { return this.volume; }
  playVideo() { playCount++; this.events.onStateChange({ data: 1, target: this }); }
  pauseVideo() { pauseCount++; this.events.onStateChange({ data: 2, target: this }); }
  destroy() {}
}
dom.window.YT = { Player };

const React = await import('react');
const { act } = React;
const { createRoot } = await import('react-dom/client');
const { MotionGlobalConfig } = await import('framer-motion');
MotionGlobalConfig.skipAnimations = true;
MotionGlobalConfig.instantAnimations = true;
const { default: App } = await import(pathToFileURL(path.resolve('qa/App.mjs')).href);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const buttons = () => [...document.querySelectorAll('button')];
const byText = text => {
  const button = buttons().find(el => el.textContent.includes(text));
  assert.ok(button, `Button should exist: ${text}`); return button;
};
const click = async button => { await act(async () => { button.click(); await wait(120); }); };
let root;

test('Complete romantic journey, respectful response and persistent beginning', { timeout: 20000 }, async t => {
  try {
    localStorage.setItem('clarice-alberti:our-beginning', String(Date.now() - 60000));
    localStorage.setItem('clarice-alberti:our-beginning:v2', String(Date.now() - 30000));
    await act(async () => { root = createRoot(document.getElementById('root')); root.render(React.createElement(App)); await wait(100); });

    await t.test('The reset ignores the old test acceptance and waits for a fresh interaction', () => {
      assert.match(document.querySelector('h1').textContent, /Oi, Clarice/);
      assert.equal(document.getElementById('universo'), null);
      assert.equal(document.getElementById('sim'), null);
      assert.equal(playCount, 0);
      assert.ok(requestedAssets.includes('/AlbertiLover/audio/config.json'));
      assert.equal(localStorage.getItem('clarice-alberti:our-beginning:v3'), null);
    });

    await t.test('Starting unlocks the chapters and keeps the same player during navigation', async () => {
      await click(byText('Começar nossa história'));
      for (const id of ['universo', 'detalhes', 'lua', 'pedido']) assert.ok(document.getElementById(id));
      assert.ok(playCount > 0);
      assert.ok(document.querySelector('.youtube-dock').classList.contains('dock-visible'));
      const iframe = document.querySelector('.youtube-dock iframe');
      await click(byText('Continuar'));
      await click(byText('Vamos até a Lua?'));
      assert.ok(scrolled.includes('universo') && scrolled.includes('detalhes') && scrolled.includes('lua'));
      assert.equal(document.querySelector('.youtube-dock iframe'), iframe);
      assert.equal(playerCount, 1);
      assert.equal(document.querySelectorAll('.detail-card').length, 4);
      assert.equal(new URL(document.querySelector('.drawing-frame img').getAttribute('src'), location.href).pathname, '/AlbertiLover/images/clarice-alberti-desenho.png');
      assert.match(document.querySelector('.typewriter-text').textContent, /escolheria aquele em que você estivesse comigo/);
      const pauseButton = document.querySelector('[aria-label="Pausar música"]');
      assert.ok(pauseButton);
      await click(pauseButton);
      assert.ok(pauseCount > 0);
      await click(document.querySelector('[aria-label="Reproduzir música"]'));
      assert.ok(playCount >= 2);
    });

    await t.test('The question waits three seconds and thinking is respected', async () => {
      // Earlier interactions total less than the requested suspense interval.
      assert.equal(buttons().some(el => el.textContent.includes('SIMMMM!')), false);
      await act(async () => { await wait(3200); });
      await act(async () => { await wait(500); });
      await click(byText('Preciso pensar'));
      const modal = document.querySelector('[role="dialog"]');
      assert.ok(modal);
      assert.match(modal.textContent, /confortável com qualquer decisão/);
      assert.equal(localStorage.getItem('clarice-alberti:our-beginning:v3'), null);
      assert.equal(document.body.style.overflow, 'hidden');
      await click(byText('Voltar para nossa história'));
      assert.equal(document.querySelector('[role="dialog"]'), null);
      assert.equal(document.body.style.overflow, '');
      assert.equal(scrolled.at(-1), 'surpresa');
    });

    let originalBeginning;
    await t.test('Accepting celebrates and records the actual click time', async () => {
      const before = Date.now();
      await click(byText('SIMMMM!'));
      originalBeginning = Number(localStorage.getItem('clarice-alberti:our-beginning:v3'));
      assert.ok(originalBeginning >= before && originalBeginning <= Date.now());
      assert.match(document.getElementById('sim').textContent, /ELA DISSE SIM/);
      assert.ok(document.querySelector('[role="timer"]'));
      assert.equal(scrolled.at(-1), 'sim');
      const oldValue = document.querySelector('[role="timer"]').textContent;
      await act(async () => { await wait(1100); });
      assert.notEqual(document.querySelector('[role="timer"]').textContent, oldValue);
    });

    await t.test('Returning restores the counter without resetting the date', async () => {
      await act(async () => { root.unmount(); });
      await act(async () => { root = createRoot(document.getElementById('root')); root.render(React.createElement(App)); await wait(100); });
      await act(async () => { await wait(400); });
      assert.ok(document.querySelector('[role="timer"]'));
      assert.equal(Number(localStorage.getItem('clarice-alberti:our-beginning:v3')), originalBeginning);
      assert.equal(scrolled.at(-1), 'sim');
      await click(byText('Rever nossa história'));
      assert.equal(Number(localStorage.getItem('clarice-alberti:our-beginning:v3')), originalBeginning);
      assert.equal(scrolled.at(-1), 'surpresa');
    });
  } finally {
    if (root) await act(async () => root.unmount());
    dom.window.close();
  }
});
