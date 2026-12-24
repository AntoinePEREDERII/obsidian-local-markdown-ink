import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const bundle = readFileSync('main.js', 'utf8');
const note = readFileSync('fixtures/observatoire.md', 'utf8');

function setup(storage = new Map()) {
	const state = { storage, draws: 0, notices: [], writes: 0 };
	const module = {};
	state.events = {};
	class Plugin {
		register(fn) { state.stop = fn; }
		registerEvent() {}
		registerObsidianProtocolHandler(name, handler) {
			assert.equal(name, 'local-ink-palette');
			state.squeeze = handler;
		}
		addRibbonIcon(icon, label, fn) { state.ribbon = fn; }
		addCommand(command) { state.toggle = command.callback; }
	}
	class Notice {
		constructor(message) { state.notices.push(message); }
	}
	state.flush = () => state.frame?.();
	runInNewContext(bundle, {
		window: {
			setTimeout(fn) { state.hold = fn; return 3; },
			clearTimeout() { state.hold = null; },
			requestAnimationFrame(fn) { state.frame = () => { state.frame = null; fn(); }; return 1; },
			cancelAnimationFrame() { state.frame = null; },
		},
		module,
		require(name) {
			assert.equal(name, 'obsidian');
			return { Plugin, Notice, MarkdownView: class {} };
		},
		ResizeObserver: class { constructor(fn) { state.resize = fn; } observe() {} disconnect() {} },
	});
	const page = {
		querySelectorAll: () => state.blocks ?? [],
		getBoundingClientRect: () => ({ left:5, top:10 }),
		clientWidth: 640, clientHeight: 480, scrollHeight: 960, scrollLeft: 0, scrollTop: 120,
		win: { getComputedStyle: () => ({ fontSize: '16px' }) },
		addEventListener(name, fn) { state.events[name] = fn; }, removeEventListener(name) { delete state.events[name]; },
		ownerDocument: { getSelection: () => null, createElement: tag => ['button', 'div'].includes(tag) ? {
			children: [], setAttribute(k,v) { this[k] = v; }, appendChild(child) { this.children.push(child); },
			remove() { state.bar = null; }
		} : tag === 'span' ? {remove() { state.counter = null; }} : ({
			addEventListener: page.addEventListener, removeEventListener: page.removeEventListener,
			getContext: () => ({
				save() {}, restore() {}, drawImage() {}, scale() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { state.draws++; },
			}),
			setPointerCapture() {}, getBoundingClientRect: () => ({ left: 5, top: 10 }),
			remove() { state.canvas = null; },
		}) },
	};
	state.view = {
		file: { path: 'observatoire.md', stat: { size: note.length, mtime: 42 } },
		getMode: () => 'preview',
		contentEl: { addEventListener: page.addEventListener, removeEventListener: page.removeEventListener,
			querySelector: () => page, appendChild(el) { if (el.children) state.bar = el; else if (el.getContext) state.canvas = el; else state.counter = el; } },
	};
	const plugin = new module.exports.default();
	plugin.app = {
		workspace: { onLayoutReady(fn) { fn(); }, on(name, fn) { state.events[name] = fn; }, getActiveViewOfType: () => state.view },
		vault: { on() {}, offref() {} },
		loadLocalStorage: key => structuredClone(state.storage.get(key)),
		saveLocalStorage(key, data) {
			if (state.full) throw Error('Quota');
			state.storage.set(key, structuredClone(data));
			state.writes++;
		},
	};
	plugin.onload();
	state.flush();
	state.click = label => {
		const button = state.bar.children.find(el => el.textContent === label);
		assert.ok(button, label);
		if (!button.disabled) button.onclick();
	};
	state.trace = (pointerType = 'pen') => {
		const event = { preventDefault() {}, pointerType, pointerId: 1, clientX: 10, clientY: 20 };
		state.canvas.onpointerdown(event);
		state.canvas.onpointermove({ ...event, clientX: 20 });
		state.canvas.onpointerup(event);
	};
	return state;
}

test('mobile bundle loads with only Obsidian and a simulated browser', () => {
	assert.equal(JSON.parse(readFileSync('manifest.json')).isDesktopOnly, false);
	const s = setup();
	s.view.getMode = () => 'source';
	s.toggle();
	assert.equal(s.notices.length, 1);
	assert.equal(s.writes, 0);
});

test('only pen strokes persist, with scroll offset, then replay on reopen', () => {
	const s = setup();
	s.toggle();
	s.trace('touch');
	assert.equal(s.writes, 0);
	s.trace();
	assert.equal(s.writes, 1);
	const data = [...s.storage.values()][0];
	assert.deepEqual(data.strokes, [[[5,130],[15,130],[5,130]]]);
	assert.ok(!JSON.stringify(data).includes('Sélène'));
	s.toggle();
	assert.equal(s.canvas.className, 'local-ink-reading');
	s.draws = 0;
	s.toggle();
	assert.equal(s.draws, 1);
	s.stop();
	assert.equal(s.canvas, null);
});

test('changed note keeps old ink without displaying or overwriting it', () => {
	const s = setup();
	s.toggle();
	s.trace();
	s.toggle();
	s.view.file.stat.mtime++;
	s.toggle();
	assert.equal(s.canvas, null);
	assert.equal(s.notices.length, 1);
	assert.equal(s.writes, 1);
});

test('storage failure closes overlay and warns', () => {
	const s = setup();
	s.full = true;
	s.toggle();
	s.trace();
	assert.equal(s.canvas, null);
	assert.equal(s.notices.length, 1);
	assert.equal(s.writes, 0);
});

test('legacy ink survives viewport height changes without rewriting on open', () => {
	const s = setup();
	s.toggle();
	s.trace();
	s.toggle();
	const page = s.view.contentEl.querySelector();
	page.scrollHeight = page.clientHeight = 1100;
	s.draws = 0;
	s.toggle();
	assert.equal(s.draws, 1);
	assert.equal(s.writes, 1);
	s.trace();
	assert.equal([...s.storage.values()][0].strokes.length, 2);
});

test('width, font and invalid data produce distinct notices without overwriting ink', () => {
	const s = setup();
	s.toggle();
	s.trace();
	s.toggle();
	const page = s.view.contentEl.querySelector();
	page.clientWidth = 400;
	s.toggle();
	assert.match(s.notices.at(-1), /400.*640/);
	page.clientWidth = 640;
	page.win.getComputedStyle = () => ({ fontSize: '22px' });
	s.toggle();
	assert.match(s.notices.at(-1), /police/);
	const data = [...s.storage.values()][0];
	data.layout = '{';
	s.toggle();
	assert.match(s.notices.at(-1), /illisible/);
	data.strokes = [[null]];
	s.toggle();
	assert.match(s.notices.at(-1), /invalides/);
	assert.equal(s.canvas, null);
	assert.equal(s.writes, 1);
});

test('cancelled touch does not close the active pen overlay', () => {
	const s = setup();
	s.toggle();
	s.canvas.onpointercancel({ pointerId: 2, pointerType: 'touch' });
	s.trace();
	assert.equal(s.writes, 1);
});

test('keyboard dismissal keeps ink active on the same reading view', () => {
	const s = setup();
	s.toggle();
	const page = s.view.contentEl.querySelector();
	page.clientHeight = page.scrollHeight = 1024;
	s.events['layout-change'](); s.flush();
	s.resize();
	s.events.scroll();
	assert.equal(s.canvas.height, 1024);
	s.trace();
	assert.equal(s.writes, 1);
	s.events['file-open']();
	s.ribbon();
	assert.equal(s.canvas.className, 'local-ink-reading');
	assert.equal(typeof s.events.scroll, 'function');
});

test('ribbon opens ink and real mode changes or width changes close it', () => {
	const s = setup();
	s.ribbon();
	assert.ok(s.canvas);
	s.view.contentEl.querySelector().clientWidth = 350;
	s.resize();
	assert.equal(s.canvas, null);
	s.ribbon();
	s.view.getMode = () => 'source';
	s.events['layout-change'](); s.flush();
	assert.equal(s.canvas, null);
});

test('selection blocked only while writing, count survives reopening', () => {
	const s = setup();
	s.toggle();
	let stops = 0;
	const e = { preventDefault() { stops++; } };
	s.events.selectstart(e);
	s.events.touchstart(e);
	s.canvas.oncontextmenu(e);
	assert.equal(stops, 3);
	assert.equal(s.counter.textContent, '0 traits locaux');
	s.trace();
	assert.equal(s.counter.textContent, '1 trait local');
	s.toggle();
	assert.equal(s.events.selectstart, undefined);
	assert.equal(s.events.touchstart, undefined);
	assert.equal(s.counter, null);
	s.toggle();
	assert.equal(s.counter.textContent, '1 trait local');
});

test('batched pen samples persist and a cancelled stroke keeps the overlay open', () => {
	const s = setup();
	s.toggle();
	const e = { pointerType: 'pen', pointerId: 7, clientX: 10, clientY: 20, preventDefault() {} };
	s.canvas.onpointerdown(e);
	s.canvas.onpointercancel(e);
	assert.equal(s.writes, 0);
	s.canvas.onpointerdown(e);
	s.canvas.onpointermove({ ...e, getCoalescedEvents: () => [e, {...e, clientX: 35}] });
	s.canvas.onpointerup(e);
	assert.deepEqual([...s.storage.values()][0].strokes[0], [[5,130],[5,130],[30,130],[5,130]]);
});

test('automatic reading on startup and mode switch never intercepts input or saves', () => {
	const first = setup();
	first.toggle();
	first.trace();
	first.stop();
	const s = setup(first.storage);
	assert.equal(s.draws, 1);
	assert.equal(s.canvas.className, 'local-ink-reading');
	assert.equal(s.canvas.onpointerdown, undefined);
	assert.equal(s.events.selectstart, undefined);
	s.events.scroll();
	assert.equal(s.draws, 2);
	s.view.getMode = () => 'source';
	s.events['layout-change'](); s.flush();
	assert.equal(s.canvas, null);
	s.view.getMode = () => 'preview';
	s.events['layout-change'](); s.flush();
	assert.equal(s.draws, 3);
	s.view.file.path = 'autre.md';
	s.events['file-open'](); s.flush();
	assert.equal(s.canvas, null);
	s.view.file.path = 'observatoire.md';
	s.events['file-open'](); s.flush();
	assert.equal(s.draws, 4);
	assert.equal(s.writes, 0);
	s.events['layout-change']();
	s.stop(); s.flush();
	assert.equal(s.canvas, null);
});

test('floating tools preserve colors, erase and restore a complete gesture', () => {
	const s = setup();
	s.click('Annoter');
	s.click('Bleu');
	s.trace();
	s.click('Surligneur');
	s.trace();
	const saved = () => [...s.storage.values()][0];
	assert.deepEqual(saved().styles, [{color:'Bleu', highlight:false},{color:'Jaune', highlight:true}]);
	s.click('Gomme');
	s.trace();
	assert.equal(saved().strokes.length, 0);
	s.click('Annuler');
	assert.equal(saved().strokes.length, 2);
	s.click('Rétablir');
	assert.equal(saved().strokes.length, 0);
	s.click('Annuler');
	s.click('Stylo');
	s.trace();
	s.click('Rétablir');
	assert.equal(saved().strokes.length, 3);
	assert.equal(saved().styles[2].color, 'Bleu');
	s.click('Terminer');
	assert.equal(s.canvas.className, 'local-ink-reading');
	const next = setup(s.storage);
	assert.equal(next.draws, 3);
	assert.equal(next.writes, 0);
	next.click('Annoter');
	next.click('Annuler');
	assert.equal(next.writes, 0);
});

test('legacy points default to red and unknown styles cannot be overwritten', () => {
	const s = setup();
	s.toggle(); s.trace(); s.stop();
	const entry = () => [...s.storage.values()][0];
	delete entry().styles;
	const legacy = setup(s.storage);
	legacy.click('Annoter');
	legacy.click('Vert');
	legacy.trace();
	assert.equal(entry().styles[0].color, 'Rouge');
	assert.equal(entry().styles[1].color, 'Vert');
	legacy.stop();
	entry().styles[0].color = 'invalid';
	const broken = setup(s.storage);
	broken.toggle();
	assert.equal(broken.writes, 0);
	assert.match(broken.notices.at(-1), /invalides/);
});

function finger(s, time, options = {}) {
	const event = { pointerType:'touch', isPrimary:true, pointerId:3, width:10, height:10,
		clientX:50, clientY:100, preventDefault() {}, ...options };
	s.canvas.onpointerdown({...event, timeStamp:time});
	s.canvas.onpointerup({...event, timeStamp:time + (options.duration ?? 50)});
}

test('finger double tap toggles eraser and restores highlighter and color without writing', () => {
	const s = setup();
	s.click('Annoter'); s.click('Surligneur'); s.click('Violet');
	const active = label => s.bar.children.find(el => el.textContent === label)['aria-pressed'];
	finger(s, 100); finger(s, 300);
	assert.equal(active('Gomme'), 'true');
	assert.equal(s.writes, 0);
	finger(s, 500); finger(s, 680);
	assert.equal(active('Surligneur'), 'true');
	assert.equal(active('Violet'), 'true');
	s.trace(); s.trace();
	assert.equal(s.writes, 2);
	assert.equal([...s.storage.values()][0].styles[1].color, 'Violet');
});

test('palm, long press, distant or slow taps and drag never activate eraser', () => {
	const s = setup();
	s.click('Annoter');
	for (const opt of [{width:70},{isPrimary:false},{duration:300},{clientX:240}]) {
		finger(s,1000); finger(s,1170,opt);
		s.events.scroll();
	}
	finger(s,2000); finger(s,2600);
	const e = {pointerType:'touch', isPrimary:true, width:5, height:5, pointerId:3,
		clientX:50, clientY:100, timeStamp:2700, preventDefault() {}};
	s.canvas.onpointerdown(e);
	s.canvas.onpointermove({...e, clientY:200});
	s.canvas.onpointerup({...e, timeStamp:2800});
	assert.equal(s.bar.children.find(el=>el.textContent==='Stylo')['aria-pressed'], 'true');
	assert.equal(s.writes,0);
});

function path(s, points, hold = false) {
	const event = ([clientX, clientY, pressure]) => ({pointerType:'pen', pointerId:4,
		clientX, clientY, pressure, preventDefault() {}});
	s.canvas.onpointerdown(event(points[0]));
	for (const point of points.slice(1)) s.canvas.onpointermove(event(point));
	if (hold) s.hold();
	s.canvas.onpointerup(event(points.at(-1)));
}
const entry = s => [...s.storage.values()][0];

test('pen pressure, selectable width and hold recognition survive reload', () => {
	const s = setup();
	s.click('Annoter'); s.click('2 px');
	path(s, [[20,40,.1],[40,41,.9],[70,40,.5]]);
	const widths = entry(s).styles[0].widths;
	assert.ok(widths[1] > widths[0]);
	assert.equal(widths[2],4);
	path(s, [[20,40],[40,41],[70,40]],true);
	path(s, [[20,40],[80,40],[80,90],[20,90],[20,40]],true);
	path(s, Array.from({length:25},(_,i)=>[100+40*Math.cos(i*Math.PI/12),100+20*Math.sin(i*Math.PI/12)]),true);
	assert.deepEqual(entry(s).strokes.map(p=>p.length),[4,2,5,65]);
	s.click('Terminer');
	assert.equal(s.notices.length,0);
	assert.ok(s.draws > 10);
});

test('pixel mask affects only crossed marks and survives reload, clear needs confirmation', () => {
	const s = setup();
	s.click('Annoter');
	path(s, [[15,50],[150,50]]);
	path(s, [[15,120],[150,120]]);
	s.click('Gomme'); s.click('Pixel');
	path(s, [[75,40],[75,60]]);
	assert.equal(entry(s).styles[0].masks.length,1);
	assert.equal(entry(s).styles[1].masks,undefined);
	s.click('Terminer'); s.click('Annoter'); s.click('Gomme');
	s.click('Tout effacer');
	assert.equal(entry(s).strokes.length,2);
	s.click('Confirmer');
	assert.equal(entry(s).strokes.length,0);
	s.click('Annuler');
	assert.equal(entry(s).styles[0].masks.length,1);
	s.click('Gomme');
	assert.equal(s.bar.children.find(el=>el.textContent==='Stylo')['aria-pressed'],'true');
});

test('unique block moves with markup, ambiguous block stays hidden across saves', () => {
	const s = setup();
	const block = y => ({tagName:'P', textContent:'Lune fictive', getBoundingClientRect:()=>({left:5,top:y,height:22})});
	s.blocks=[block(10)];
	s.click('Annoter'); s.trace(); s.click('Terminer');
	assert.ok(entry(s).styles[0].anchor);
	assert.ok(!JSON.stringify(entry(s)).includes('Lune'));
	s.view.file.stat.mtime++;
	s.blocks=[block(90)];
	s.click('Annoter');
	s.trace();
	assert.equal(entry(s).strokes[0][0][1],210);
	s.click('Terminer');
	s.blocks=[block(90),block(150)];
	s.view.file.stat.mtime++;
	s.click('Annoter');
	assert.match(s.notices.at(-1),/masqués/);
	s.trace();
	assert.equal(entry(s).styles.filter(style=>style.hidden).length,2);
	assert.equal(entry(s).strokes.length,3);
	s.click('Gomme'); s.click('Tout effacer'); s.click('Confirmer');
	assert.equal(entry(s).strokes.length,0);
	s.click('Annuler');
	assert.equal(entry(s).styles.filter(style=>style.hidden).length,2);
});

test('palette URI starts drawing, folds and expands without losing color or undo history', () => {
	const s = setup();
	s.squeeze({action:'local-ink-palette'});
	assert.equal(s.bar['data-collapsed'], 'false');
	s.click('Surligneur');
	s.click('Bleu');
	s.trace();
	const canvas = s.canvas;
	s.squeeze({action:'local-ink-palette', file:'autre.md', command:'clear'});
	assert.equal(s.bar['data-collapsed'], 'true');
	assert.equal(s.writes, 1);
	assert.equal(s.canvas, canvas);
	s.trace();
	assert.equal(entry(s).styles[1].color, 'Bleu');
	assert.equal(entry(s).styles[1].highlight, true);
	s.squeeze();
	assert.equal(s.bar['data-collapsed'], 'false');
	s.click('Annuler');
	assert.equal(entry(s).strokes.length, 1);
	s.click('Réduire');
	s.click('Palette · Surligneur');
	assert.equal(s.bar['data-collapsed'], 'false');
	s.click('Terminer');
	assert.equal(s.canvas.className, 'local-ink-reading');
});

test('squeeze leaves pen input alone, disarms clear and ignores non-reading views', () => {
	const s = setup();
	s.click('Annoter');
	const e = {pointerType:'pen', pointerId: 7, clientX:10, clientY:30, preventDefault() {}};
	s.canvas.onpointerdown(e);
	s.squeeze();
	assert.equal(s.bar['data-collapsed'], 'false');
	s.canvas.onpointerup(e);
	s.click('Gomme');
	s.click('Tout effacer');
	s.squeeze();
	s.squeeze();
	assert.ok(s.bar.children.some(el => el.textContent === 'Tout effacer'));
	assert.equal(s.writes, 1);
	s.view.getMode = () => 'source';
	s.squeeze();
	assert.equal(s.canvas, null);
	assert.match(s.notices.at(-1), /reading view/);
	s.stop();
	s.view.getMode = () => 'preview';
	s.squeeze();
	assert.equal(s.canvas, null);
});
