import { colors, type Mark, type Point } from './ink';

export function render(ctx: CanvasRenderingContext2D, mark: Mark, x: number, y: number) {
	const { points, color, highlight, widths } = mark;
	const first = points[0];
	if (!first) return;
	ctx.strokeStyle = colors[color];
	ctx.lineWidth = highlight ? 16 : widths?.[0] ?? 2;
	ctx.globalAlpha = highlight ? 0.38 : 1;
	ctx.beginPath();
	ctx.moveTo(first[0]-x,first[1]-y);
	for (let i=0; i<points.length; i++) {
		const p = points[i];
		if (!p) continue;
		if (widths && !highlight && i > 0) {
			ctx.stroke();
			ctx.beginPath();
			const previous = points[i-1] ?? first;
			ctx.moveTo(previous[0]-x,previous[1]-y);
			ctx.lineWidth = widths[i] ?? 2;
		}
		ctx.lineTo(p[0]-x,p[1]-y);
	}
	ctx.stroke();
}

export function erase(ctx: CanvasRenderingContext2D, path: Point[], x: number, y: number) {
	ctx.save();
	ctx.globalCompositeOperation = 'destination-out';
	ctx.globalAlpha = 1;
	ctx.lineWidth = 12;
	ctx.beginPath();
	for (const p of path) ctx.lineTo(p[0]-x,p[1]-y);
	ctx.stroke();
	ctx.restore();
}
