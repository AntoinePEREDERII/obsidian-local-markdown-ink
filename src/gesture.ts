// Only count short single-finger contacts on the drawing surface.
// Never delay Pencil input to wait for a second tap.
export function fingerShortcut(toggle: () => void) {
	let down: PointerEvent | undefined;
	let first: PointerEvent | undefined;
	const reset = () => { down = first = undefined; };
	const distance = (a: PointerEvent, b: PointerEvent) =>
		Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
	const valid = (event: PointerEvent) =>
		event.pointerType === 'touch' && event.isPrimary && Math.max(event.width, event.height) <= 42;
	return {
		reset,
		start(event: PointerEvent) {
			if (!valid(event) || down) return reset();
			down = event;
		},
		move(event: PointerEvent) {
			if (down && (event.pointerId !== down.pointerId || !valid(event) || distance(event, down) > 12)) reset();
		},
		end(event: PointerEvent) {
			if (!down || event.pointerId !== down.pointerId || !valid(event) ||
				event.timeStamp - down.timeStamp > 220 || distance(event, down) > 12) return reset();
			down = undefined;
			if (first && event.timeStamp - first.timeStamp <= 350 && distance(event, first) <= 32) {
				reset();
				toggle();
			} else first = event;
		},
	};
}
