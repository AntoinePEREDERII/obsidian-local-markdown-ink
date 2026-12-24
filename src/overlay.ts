import { nearest } from './anchors';
import { render, erase } from './render';
import { snap, widthAt } from './shapes';
import { fingerShortcut } from './gesture';
import { checkLayout, InkError, type Layout } from './layout';
import { Notice, type App, type MarkdownView, type TFile } from 'obsidian';

import { load, touches, type Mark, type Point } from './ink';
import { toolbar } from './toolbar';

export function attachInk(app: App, view: MarkdownView, file: TFile, stop: () => void, writing: boolean, toggle: () => void) {
	const page = view.contentEl.querySelector<HTMLElement>('.markdown-preview-view');
	if (!page || !page.clientWidth || !page.clientHeight) throw new Error('No preview');
	const key = 'local-markdown-ink:v1:' + file.path;
	const measure = (): Layout => [file.stat.mtime, file.stat.size, page.clientWidth,
		page.scrollHeight, page.win.getComputedStyle(page).fontSize];
	const measured = measure();
	const layout = JSON.stringify(measured);
	let strokes = load(app.loadLocalStorage(key), measured, page);
	let hidden = strokes.filter(mark => mark.hidden);
	strokes = strokes.filter(mark => !mark.hidden);
	if (hidden.length) new Notice(`${hidden.length} trait(s) sans ancrage fiable, conservés mais masqués.`);
	let pointer: number | undefined;
	const tools = toolbar(page.ownerDocument, writing, toggle, history, () => pointer !== undefined, () => { if (strokes.length || hidden.length) commit([], undefined, []); });
	if (!writing && !strokes.length) {
		view.contentEl.appendChild(tools.bar);
		return { detach: () => tools.bar.remove(), togglePalette: tools.togglePalette };
	}
	const canvas = page.ownerDocument.createElement('canvas');
	canvas.className = writing ? 'local-markdown-ink' : 'local-ink-reading';
	const ctx = canvas.getContext('2d', { desynchronized: true });
	if (!ctx) throw new Error('Canvas unavailable');

	let scratch: HTMLCanvasElement | undefined;
	const draw = (mark: Mark) => {
		const x = page.scrollLeft, y = page.scrollTop;
		if (!mark.masks?.length) return render(ctx, mark, x, y);
		scratch ??= page.ownerDocument.createElement('canvas');
		scratch.width = canvas.width;
		scratch.height = canvas.height;
		const layer = scratch.getContext('2d');
		if (!layer) return;
		layer.scale(scale, scale);
		layer.lineCap = layer.lineJoin = 'round';
		render(layer, mark, x, y);
		for (const mask of mark.masks) erase(layer, mask, x, y);
		ctx.globalAlpha = 1;
		ctx.drawImage(scratch, 0, 0, canvas.width/scale, canvas.height/scale);
	};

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
	function commit(next: Mark[], from?: Mark[][], retained = hidden) {
		try {
			checkLayout(layout, measure());
			if (view.file !== file || key !== 'local-markdown-ink:v1:' + file.path) throw new Error('Note changed');
			const saved = [...next, ...retained];
			app.saveLocalStorage(key, {
				layout, strokes: saved.map(mark => mark.points),
				styles: saved.map(({ points: _points, ...style }) => style),
			});
		} catch {
			stop();
			new Notice('Change not saved. Check note layout and local storage.');
			return;
		}
		if (from) from.pop();
		else redo.length = 0;
		const stack = from === undo ? redo : undo;
		stack.push([...strokes, ...hidden]);
		hidden = retained;
		if (stack.length > 50) stack.shift();
		strokes = next;
		updateCount();
		if (from || tools.tool !== 'Stylo') paint();
	}
	function history(forward: boolean) {
		const stack = forward ? redo : undo;
		const next = stack[stack.length - 1];
		if (next) commit(next.filter(mark => !mark.hidden), stack, next.filter(mark => mark.hidden));
	}
	let timer: number | undefined;
	const cancelHold = () => {
		if (timer !== undefined) window.clearTimeout(timer);
		timer = undefined;
	};
	if (writing) {
		const selection = page.ownerDocument.getSelection();
		if (selection?.anchorNode && page.contains(selection.anchorNode)) selection.removeAllRanges();
		view.contentEl.addEventListener('selectstart', prevent, true);
		canvas.addEventListener('touchstart', prevent, { passive: false });
		canvas.oncontextmenu = prevent;

		let current: Point[] = [];
		let widths: number[] = [];
		let snapped: Point[] | undefined;
		let held: Point | undefined;
		const mark = (): Mark => {
			const result: Mark = { points: snapped ?? current, color: tools.color, highlight: tools.tool === 'Surligneur' };
			if (!result.highlight && (tools.width !== 2 || (!snapped && widths.some(w => w !== 2)))) {
				result.widths = snapped ? snapped.map(() => tools.width) : widths;
			}
			return result;
		};
		const hold = (last: Point) => {
			if (tools.tool === 'Gomme' || current.length < 3) return;
			if (held && Math.hypot(last[0]-held[0],last[1]-held[1]) <= 4) return;
			held = last;
			cancelHold();
			if (snapped) {
				snapped = undefined;
				paint();
				draw(mark());
			}
			timer = window.setTimeout(() => {
				snapped = snap(current);
				if (snapped) {
					paint();
					draw(mark());
				}
			}, 550);
		};
		let left = 0, top = 0, scrollX = 0, scrollY = 0;
		const point = (event: PointerEvent): Point => [event.clientX - left + scrollX, event.clientY - top + scrollY];
		canvas.onpointerdown = event => {
			event.preventDefault();
			if (pointer !== undefined) return shortcut.reset();
			shortcut.start(event);
			if (event.pointerType !== 'pen') return;
			tools.cancelClear();
			try { canvas.setPointerCapture(event.pointerId); } catch { /* Implicit touch capture can still deliver moves. */ }
			held = snapped = undefined;
			widths = [widthAt(event.pressure, tools.width)];
			pointer = event.pointerId;
			const bounds = canvas.getBoundingClientRect();
			left = bounds.left;
			top = bounds.top;
			scrollX = page.scrollLeft;
			scrollY = page.scrollTop;
			current = [point(event)];
			if (tools.tool !== 'Gomme') draw(mark());
		};
		const extend = (event: PointerEvent) => {
			const last = current[current.length - 1];
			if (!last) return;
			let previous = last;
			const samples = event.getCoalescedEvents?.();
			for (const sample of samples?.length ? samples : [event]) {
				const next = point(sample);
				current.push(next);
				const width = sample.pressure ? widthAt(sample.pressure, tools.width) : widths[widths.length-1] ?? tools.width;
				widths.push(width);
				if (tools.tool === 'Gomme') {
					if (tools.pixels) erase(ctx, [previous,next],scrollX,scrollY);
				} else if (!snapped) {
					render(ctx, { points: [previous,next], widths: [width,width], color: tools.color,
						highlight: tools.tool === 'Surligneur' }, scrollX,scrollY);
				}
				previous = next;
			}
			if (pointer !== undefined) hold(previous);
		};
		canvas.onpointermove = event => {
			if (event.pointerId === pointer) extend(event);
			else if (event.pointerType === 'touch') shortcut.move(event);
		};
		canvas.onpointerup = event => {
			if (event.pointerType === 'touch') return shortcut.end(event);
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			cancelHold();
			extend(event);
			if (tools.tool === 'Gomme') {
				let changed = false;
				const remaining = strokes.flatMap(stroke => {
					if (!touches(stroke, current)) return [stroke];
					changed = true;
					return tools.pixels ? [{ ...stroke, masks: [...(stroke.masks ?? []), current] }] : [];
				});
				if (changed) commit(remaining);
				else paint();
			} else {
				const stroke = mark();
				const start = stroke.points[0];
				const anchor = start && nearest(page, start);
				if (anchor) stroke.anchor = anchor;
				commit([...strokes, stroke]);
			}
		};
		canvas.onpointercancel = event => {
			shortcut.reset();
			if (event.pointerId !== pointer) return;
			pointer = undefined;
			cancelHold();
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
		cancelHold();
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
	const detach = () => {
		cancelHold();
		app.vault.offref(modified);
		resize.disconnect();
		page.removeEventListener('scroll', refresh);
		view.contentEl.removeEventListener('selectstart', prevent, true);
		canvas.removeEventListener('touchstart', prevent);
		if (writing) counter.remove();
		tools.bar.remove();
		canvas.remove();
	};
	return { detach, togglePalette: tools.togglePalette };
}
