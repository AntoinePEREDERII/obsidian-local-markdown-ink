import { colors, type Color, type Tool } from './ink';

export function toolbar(doc: Document, writing: boolean, toggle: () => void,
	history: (redo: boolean) => void, busy: () => boolean, clear: () => void) {
	const bar = doc.createElement('div');
	bar.className = 'local-ink-tools';
	bar.setAttribute('role', 'group');
	bar.setAttribute('aria-label', 'Annotation');
	const button = (label: string, run: () => void) => {
		const el = doc.createElement('button');
		el.type = 'button';
		el.textContent = label;
		el.onclick = () => { if (!busy()) run(); };
		bar.appendChild(el);
		return el;
	};
	let previous: Exclude<Tool, 'Gomme'> = 'Stylo';
	let collapsed = false;
	const state = {
		togglePalette: () => {
			if (!writing || busy()) return;
			resetClear();
			collapsed = !collapsed;
			showMode();
		},
		cancelClear: () => { /* no pending action */ },
		swap: () => { if (writing && !busy()) select(state.tool === 'Gomme' ? previous : 'Gomme'); },
		bar, width: 2, pixels: false, tool: 'Stylo' as Tool, color: 'Rouge' as Color,
		sync: (_undo: boolean, _redo: boolean) => { /* Reading mode has no history. */ },
	};
	if (!writing) {
		button('Annoter', toggle).className = 'ink-primary';
		return state;
	}
	const choices = new Map<Tool, HTMLButtonElement>();
	const preferred: Record<'Stylo' | 'Surligneur', Color> = { Stylo: 'Rouge', Surligneur: 'Jaune' };
	const swatches = new Map<Color, HTMLButtonElement>();
	const erasers: HTMLButtonElement[] = [];
	let confirming = false;
	const resetClear = () => {
		confirming = false;
		if (erasers[2]) erasers[2].textContent = 'Tout effacer';
	};
	const select = (tool: Tool) => {
		resetClear();
		for (const el of erasers) el.hidden = tool !== 'Gomme';
		if (tool !== 'Gomme') previous = tool;
		state.tool = tool;
		showMode();
		if (tool !== 'Gomme') state.color = preferred[tool];
		for (const [name, el] of choices) el.setAttribute('aria-pressed', String(name === tool));
		for (const [name, el] of swatches) el.setAttribute('aria-pressed', String(name === state.color && tool !== 'Gomme'));
	};
	for (const tool of ['Stylo', 'Surligneur', 'Gomme'] as const) {
		choices.set(tool, button(tool, () => tool === 'Gomme' && state.tool === tool ? state.swap() : select(tool)));
	}
	const thickness = button('2 px', () => {
		state.width = state.width === 2 ? 4 : state.width === 4 ? 1 : 2;
		thickness.textContent = state.width + ' px';
		select('Stylo');
	});
	thickness.title = 'Épaisseur du stylo';
	const eraser = (pixels: boolean) => {
		state.pixels = pixels;
		resetClear();
		erasers[0]?.setAttribute('aria-pressed', String(!pixels));
		erasers[1]?.setAttribute('aria-pressed', String(pixels));
	};
	erasers.push(button('Trait', () => eraser(false)), button('Pixel', () => eraser(true)),
		button('Tout effacer', () => {
			if (confirming) {
				clear();
				resetClear();
			} else {
				confirming = true;
				if (erasers[2]) erasers[2].textContent = 'Confirmer';
			}
		}));
	eraser(false);
	for (const color of Object.keys(colors) as Color[]) {
		const el = button(color, () => {
			const tool = state.tool === 'Gomme' ? previous : state.tool;
			preferred[tool] = color;
			select(tool);
		});
		el.className = 'ink-dot ink-' + color;
		el.setAttribute('aria-label', color);
		swatches.set(color, el);
	}
	state.cancelClear = resetClear;
	const undo = button('Annuler', () => history(false));
	const redo = button('Rétablir', () => history(true));
	state.sync = (canUndo, canRedo) => {
		resetClear();
		undo.disabled = !canUndo;
		redo.disabled = !canRedo;
	};
	const fold = button('Réduire', state.togglePalette);
	fold.className = 'ink-fold';
	function showMode() {
		bar.setAttribute('data-collapsed', String(collapsed));
		fold.setAttribute('aria-expanded', String(!collapsed));
		fold.textContent = collapsed ? 'Palette · ' + state.tool : 'Réduire';
	}
	button('Terminer', toggle).className = 'ink-primary';
	select('Stylo');
	return state;
}
