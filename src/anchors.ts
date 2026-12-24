import type { Mark, Point } from './ink';

export type Anchor = { id: string; x: number; y: number; height: number };

// Local matching hint only. Never persist the rendered text itself.
function signature(text: string) {
	let value = 2166136261;
	for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
	return text.length + '-' + (value >>> 0);
}

export function blocks(page: HTMLElement) {
	const result = new Map<string, Anchor | null>();
	const bounds = page.getBoundingClientRect();
	for (const el of Array.from(page.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,pre,tr'))) {
		const text = el.textContent?.trim();
		if (!text) continue;
		const id = signature(el.tagName + ' ' + text);
		const rect = el.getBoundingClientRect();
		if (!rect.height) continue;
		result.set(id, result.has(id) ? null : {
			id, x: rect.left-bounds.left+page.scrollLeft, y: rect.top-bounds.top+page.scrollTop, height: rect.height,
		});
	}
	return result;
}

export function nearest(page: HTMLElement, point: Point) {
	let best: Anchor | undefined;
	let distance = 28;
	for (const block of blocks(page).values()) {
		if (!block) continue;
		const d = Math.max(0,block.y-point[1],point[1]-block.y-block.height);
		if (d < distance) {
			distance = d;
			best = block;
		}
	}
	return best;
}

export function relocate(mark: Mark, matches: ReturnType<typeof blocks>): Mark | undefined {
	const anchor = mark.anchor;
	if (!anchor) return;
	const next = matches.get(anchor.id);
	if (!next || Math.abs(next.height-anchor.height) > 1) return;
	const shift = ([x,y]: Point): Point => [x+next.x-anchor.x,y+next.y-anchor.y];
	return { ...mark, anchor: next, points: mark.points.map(shift), masks: mark.masks?.map(path=>path.map(shift)) };
}
