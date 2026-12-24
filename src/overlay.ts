import { fingerShortcut } from './gesture';
import { checkLayout, InkError, type Layout } from './layout';
import { Notice, type App, type MarkdownView, type TFile } from 'obsidian';

import { colors, load, touches, type Mark, type Point } from './ink';
import { toolbar } from './toolbar';

export function attachInk(app: App, view: MarkdownView, file: TFile, stop: () => void, writing: boolean, toggle: () => void) {
	const page = view.contentEl.querySelector<HTMLElement>('.markdown-preview-view');
	if (!page || !page.clientWidth || !page.clientHeight) throw new Error('No preview');
	const key = 'local-markdown-ink:v1:' + file.path;
	const measure = (): Layout => [file.stat.mtime, file.stat.size, page.clientWidth,
		page.scrollHeight, page.win.getComputedStyle(page).fontSize];
	const measured = measure();
	const layout = JSON.stringify(measured);
	let strokes = load(app.loadLocalStorage(key), measured);
	let pointer: number | undefined;
	const tools = toolbar(page.ownerDocument, writing, toggle, history, () => pointer !== undefined);
	if (!writing && !strokes.length) {
		view.contentEl.appendChild(tools.bar);
		return () => tools.bar.remove();
	}
	const canvas = page.ownerDocument.createElement('canvas');
	canvas.className = writing ? 'local-markdown-ink' : 'local-ink-reading';
	const ctx = canvas.getContext('2d', { desynchronized: true });
	if (!ctx) throw new Error('Canvas unavailable');

	function draw({ points, color, highlight }: Mark) {
		const first = points[0];
		if (!first || !ctx || !page) return;
		ctx.strokeStyle = colors[color];
		ctx.lineWidth = highlight ? 16 : 2;
		ctx.globalAlpha = highlight ? 0.38 : 1;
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
	const undo: Mark[][] = [], redo: Mark[][] = [];
	const updateCount = () => {
		tools.sync(undo.length > 0, redo.length > 0);
		counter.textContent = strokes.length === 1 ? '1 trait local' : `${strokes.length} traits locaux`;
	};
	updateCount();
	const shortcut = fingerShortcut(tools.swap);
	const prevent = (event: Event) => event.preventDefault();
	function commit(next: Mark[], from?: Mark[][]) {
		try {
			checkLayout(layout, measure());
			if (view.file !== file || key !== 'local-markdown-ink:v1:' + file.path) throw new Error('Note changed');
			app.saveLocalStorage(key, {
				layout, strokes: next.map(mark => mark.points),
				styles: next.map(({ color, highlight }) => ({ color, highlight })),
			});
		} catch {
			stop();
			new Notice('Change not saved. Check note layout and local storage.');
			return;
		}
		if (from) from.pop();
		else redo.length = 0;
		const stack = from === undo ? redo : undo;
		stack.push(strokes);
		if (stack.length > 50) stack.shift();
		strokes = next;
		updateCount();
		if (from || tools.tool !== 'Stylo') paint();
	}
	function history(forward: boolean) {
		const stack = forward ? redo : undo;
		const next = stack[stack.length - 1];
		if (next) commit(next, stack);
	}
	if (writing) {
		const selection = page.ownerDocument.getSelection();
		if (selection?.anchorNode && page.contains(selection.anchorNode)) selection.removeAllRanges();
		view.contentEl.addEventListener('selectstart', prevent, true);
		canvas.addEventListener('touchstart', prevent, { passive: false });
		canvas.oncontextmenu = prevent;

		let current: Point[] = [];
		let left = 0, top = 0, scrollX = 0, scrollY = 0;
		const point = (event: PointerEvent): Point => [event.clientX - left + scrollX, event.clientY - top + scrollY];
		canvas.onpointerdown = event => {
			event.preventDefault();
			if (pointer !== undefined) return shortcut.reset();
			shortcut.start(event);
			if (event.pointerType !== 'pen') return;
			canvas.setPointerCapture(event.pointerId);
			pointer = event.pointerId;
			const bounds = canvas.getBoundingClientRect();
			left = bounds.left;
			top = bounds.top;
			scrollX = page.scrollLeft;
			scrollY = page.scrollTop;
			current = [point(event)];
			if (tools.tool !== 'Gomme') draw({ points: current, color: tools.color, highlight: tools.tool === 'Surligneur' });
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
			if (tools.tool !== 'Gomme') ctx.stroke();
		};
		canvas.onpointermove = event => {
			if (event.pointerId === pointer) extend(event);
			else if (event.pointerType === 'touch') shortcut.move(event);
		};
		canvas.onpointerup = event => {
			if (event.pointerType === 'touch') return shortcut.end(event);
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			extend(event);
			if (tools.tool === 'Gomme') {
				const remaining = strokes.filter(mark => !touches(mark, current));
				if (remaining.length !== strokes.length) commit(remaining);
			} else {
				commit([...strokes, { points: current, color: tools.color, highlight: tools.tool === 'Surligneur' }]);
			}
		};
		canvas.onpointercancel = event => {
			shortcut.reset();
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			paint();
			new Notice('Stroke interrupted. Draw it again.');
		};
	}
	// Use only the visible area. Leave drawing mode before navigating.
	view.contentEl.appendChild(canvas);
	view.contentEl.appendChild(tools.bar);
	if (writing) view.contentEl.appendChild(counter);
	// Closing the iPad command palette can resize and scroll the same preview.
	const refresh = () => {
		shortcut.reset();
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
		tools.bar.remove();
		canvas.remove();
	};
}
