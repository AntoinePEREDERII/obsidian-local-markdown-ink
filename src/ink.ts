import { checkLayout, InkError, type Layout } from './layout';

export type Point = [number, number];
export type Tool = 'Stylo' | 'Surligneur' | 'Gomme';
export const colors = {
	Rouge: '#ed5555', Bleu: '#398af4', Vert: '#12ac85',
	Violet: '#ab70f5', Jaune: '#ffcb28', Orange: '#ff892b',
};
export type Color = keyof typeof colors;
export type Mark = { points: Point[]; color: Color; highlight: boolean };

function isStroke(value: unknown): value is Point[] {
	return Array.isArray(value) && value.length > 0 &&
		value.every((p: unknown) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite));
}

export function load(value: unknown, layout: Layout): Mark[] {
	if (value === null || value === undefined) return [];
	const invalid = new InkError('D3 · Données de dessin invalides. Aucun écrasement.');
	if (typeof value !== 'object' || !('layout' in value) ||
		!('strokes' in value) || !Array.isArray(value.strokes)) throw invalid;
	const styles: unknown = 'styles' in value ? value.styles : undefined;
	if (styles !== undefined && (!Array.isArray(styles) || styles.length !== value.strokes.length)) throw invalid;
	const marks = value.strokes.map((points: unknown, index: number): Mark => {
		if (!isStroke(points)) throw invalid;
		if (!Array.isArray(styles)) return { points, color: 'Rouge', highlight: false };
		const style: unknown = styles[index];
		if (!style || typeof style !== 'object' || !('color' in style) ||
			typeof style.color !== 'string' || !Object.prototype.hasOwnProperty.call(colors, style.color) ||
			!('highlight' in style) || typeof style.highlight !== 'boolean') throw invalid;
		return { points, color: style.color as Color, highlight: style.highlight };
	});
	checkLayout(value.layout, layout);
	return marks;
}

// Sample the eraser path every 5 CSS pixels, including between fast Pencil events.
export function touches(mark: Mark, path: Point[]): boolean {
	const radius = mark.highlight ? 17 : 11;
	const near = (x: number, y: number) => {
		let previous = mark.points[0];
		for (const point of mark.points) {
			const [a, b] = previous ?? point;
			const dx = point[0] - a, dy = point[1] - b;
			const t = Math.max(0, Math.min(1, ((x-a)*dx + (y-b)*dy) / (dx*dx + dy*dy || 1)));
			if ((x-a-t*dx)**2 + (y-b-t*dy)**2 <= radius**2) return true;
			previous = point;
		}
		return false;
	};
	let previous = path[0];
	for (const point of path) {
		const [a,b] = previous ?? point;
		const dx = point[0]-a, dy = point[1]-b;
		const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
		for (let i = 1; i <= steps; i++) {
			if (near(a+dx*i/steps, b+dy*i/steps)) return true;
		}
		previous = point;
	}
	return false;
}
