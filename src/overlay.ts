import { checkLayout, InkError, type Layout } from './layout';
import { Notice, type App, type MarkdownView, type TFile } from 'obsidian';

type Point = [number, number];
type Stroke = Point[];

function isStroke(value: unknown): value is Stroke {
	return Array.isArray(value) && value.length > 0 &&
		value.every((p: unknown) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite));
}

function load(value: unknown, layout: Layout): Stroke[] {
	if (value === null || value === undefined) return [];
	if (typeof value !== 'object' || !('layout' in value) ||
		!('strokes' in value) || !Array.isArray(value.strokes) || !value.strokes.every(isStroke)) {
		throw new InkError('D3 · Données de dessin invalides. Aucun écrasement.');
	}
	checkLayout(value.layout, layout);
	return value.strokes;
}

export function attachInk(app: App, view: MarkdownView, file: TFile, stop: () => void, writing: boolean) {
	const page = view.contentEl.querySelector<HTMLElement>('.markdown-preview-view');
	if (!page || !page.clientWidth || !page.clientHeight) throw new Error('No preview');
	const key = 'local-markdown-ink:v1:' + file.path;
	const measure = (): Layout => [file.stat.mtime, file.stat.size, page.clientWidth,
		page.scrollHeight, page.win.getComputedStyle(page).fontSize];
	const measured = measure();
	const layout = JSON.stringify(measured);
	const strokes = load(app.loadLocalStorage(key), measured);
	if (!writing && !strokes.length) return undefined;
	const canvas = page.ownerDocument.createElement('canvas');
	canvas.className = writing ? 'local-markdown-ink' : 'local-ink-reading';
	const ctx = canvas.getContext('2d', { desynchronized: true });
	if (!ctx) throw new Error('Canvas unavailable');

	function draw(points: Stroke) {
		const first = points[0];
		if (!first || !ctx || !page) return;
		ctx.beginPath();
		ctx.moveTo(first[0] - page.scrollLeft, first[1] - page.scrollTop);
		for (const [x, y] of points) ctx.lineTo(x - page.scrollLeft, y - page.scrollTop);
		ctx.stroke();
	}

	const scale = page.win.devicePixelRatio || 1;
	const paint = () => {
		canvas.width = Math.round(page.clientWidth * scale);
		canvas.height = Math.round(page.clientHeight * scale);
		ctx.scale(scale, scale);
		ctx.lineCap = ctx.lineJoin = 'round';
		ctx.strokeStyle = '#ed5555';
		ctx.lineWidth = 2;
		strokes.forEach(draw);
	};
	paint();

	const counter = page.ownerDocument.createElement('span');
	counter.className = 'local-ink-count';
	const updateCount = () => {
		counter.textContent = strokes.length === 1 ? '1 trait local' : `${strokes.length} traits locaux`;
	};
	updateCount();
	const prevent = (event: Event) => event.preventDefault();
	let pointer: number | undefined;
	if (writing) {
		const selection = page.ownerDocument.getSelection();
		if (selection?.anchorNode && page.contains(selection.anchorNode)) selection.removeAllRanges();
		view.contentEl.addEventListener('selectstart', prevent, true);
		canvas.addEventListener('touchstart', prevent, { passive: false });
		canvas.oncontextmenu = prevent;

		let current: Stroke = [];
		let left = 0, top = 0, scrollX = 0, scrollY = 0;
		const point = (event: PointerEvent): Point => [event.clientX - left + scrollX, event.clientY - top + scrollY];
		canvas.onpointerdown = event => {
			event.preventDefault();
			if (event.pointerType !== 'pen' || pointer !== undefined) return;
			canvas.setPointerCapture(event.pointerId);
			pointer = event.pointerId;
			const bounds = canvas.getBoundingClientRect();
			left = bounds.left;
			top = bounds.top;
			scrollX = page.scrollLeft;
			scrollY = page.scrollTop;
			current = [point(event)];
			draw(current);
		};
		const extend = (event: PointerEvent) => {
			const last = current[current.length - 1];
			if (!last) return;
			ctx.beginPath();
			ctx.moveTo(last[0] - scrollX, last[1] - scrollY);
			const samples = event.getCoalescedEvents?.();
			for (const sample of samples?.length ? samples : [event]) {
				const next = point(sample);
				current.push(next);
				ctx.lineTo(next[0] - scrollX, next[1] - scrollY);
			}
			ctx.stroke();
		};
		canvas.onpointermove = event => {
			if (event.pointerId === pointer) extend(event);
		};
		canvas.onpointerup = event => {
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			extend(event);
			try {
				checkLayout(layout, measure());
				if (view.file !== file || key !== 'local-markdown-ink:v1:' + file.path) {
					throw new Error('Note changed');
				}
				app.saveLocalStorage(key, { layout, strokes: [...strokes, current] });
				strokes.push(current);
				updateCount();
			} catch {
				stop();
				new Notice('Stroke not saved. Check note layout and local storage.');
			}
		};
		canvas.onpointercancel = event => {
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			paint();
			new Notice('Stroke interrupted. Draw it again.');
		};
	}
	// Use only the visible area. Leave drawing mode before navigating.
	view.contentEl.appendChild(canvas);
	if (writing) view.contentEl.appendChild(counter);
	// Closing the iPad command palette can resize and scroll the same preview.
	const refresh = () => {
		try {
			checkLayout(layout, measure());
		} catch (error) {
			stop();
			if (error instanceof InkError) new Notice(error.message);
			return;
		}
		pointer = undefined;
		paint();
	};
	page.addEventListener('scroll', refresh);
	const resize = new ResizeObserver(() => {
		if (canvas.height !== Math.round(page.clientHeight * scale) ||
			canvas.width !== Math.round(page.clientWidth * scale)) refresh();
	});
	resize.observe(page);
	const modified = app.vault.on('modify', changed => {
		if (changed === file) stop();
	});
	return () => {
		app.vault.offref(modified);
		resize.disconnect();
		page.removeEventListener('scroll', refresh);
		view.contentEl.removeEventListener('selectstart', prevent, true);
		canvas.removeEventListener('touchstart', prevent);
		if (writing) counter.remove();
		canvas.remove();
	};
}
