import type { Point } from './ink';

export function snap(points: Point[]): Point[] | undefined {
	const start = points[0], end = points[points.length - 1];
	if (!start || !end || points.length < 3) return;
	let left = start[0], right = left, top = start[1], bottom = top;
	let length = 0, prev = start;
	for (const point of points) {
		const [x,y] = point;
		left = Math.min(left,x);
		right = Math.max(right,x);
		top = Math.min(top,y);
		bottom = Math.max(bottom,y);
		length += Math.hypot(x-prev[0],y-prev[1]);
		prev = point;
	}
	const gap = Math.hypot(end[0]-start[0],end[1]-start[1]);
	if (gap >= 20 && length <= gap * 1.12) return [start,end];
	const w = right-left, h = bottom-top;
	if (Math.min(w,h) < 14 || gap > Math.max(w,h)*0.28 ||
		length < 1.15*(w+h) || length > 2.45*(w+h)) return;
	const edges = points.filter(([x,y]) =>
		Math.min((x-left)/w,(right-x)/w,(y-top)/h,(bottom-y)/h) < 0.07);
	const corners: Point[] = [[left,top],[right,top],[right,bottom],[left,bottom],[left,top]];
	if (edges.length >= points.length * 0.85 && corners.every(([x,y]) =>
		points.some(([a,b]) => Math.hypot((a-x)/w,(b-y)/h) < 0.18))) return corners;
	const ellipse = points.every(([x,y]) =>
		Math.abs(Math.hypot(2*(x-left)/w-1,2*(y-top)/h-1)-1) < 0.3);
	if (!ellipse) return;
	return Array.from({length: 65}, (_,i) => [
		left+w*(1+Math.cos(i*Math.PI/32))/2, top+h*(1+Math.sin(i*Math.PI/32))/2,
	]);
}

export function widthAt(pressure: number, base: number) {
	return Number.isFinite(pressure) && pressure > 0 ?
		Math.round(base*(0.35+1.3*Math.min(1,pressure))*10)/10 : base;
}
