import { colors, type Color, type Tool } from './ink';

export function toolbar(doc: Document, writing: boolean, toggle: () => void,
	history: (redo: boolean) => void, busy: () => boolean) {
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
	const state = {
		swap: () => { if (writing && !busy()) select(state.tool === 'Gomme' ? previous : 'Gomme'); },
		bar, tool: 'Stylo' as Tool, color: 'Rouge' as Color,
		sync: (_undo: boolean, _redo: boolean) => { /* Reading mode has no history. */ },
	};
	if (!writing) {
		button('Annoter', toggle).className = 'ink-primary';
		return state;
	}
	const choices = new Map<Tool, HTMLButtonElement>();
	const preferred: Record<'Stylo' | 'Surligneur', Color> = { Stylo: 'Rouge', Surligneur: 'Jaune' };
	const swatches = new Map<Color, HTMLButtonElement>();
	const select = (tool: Tool) => {
		if (tool !== 'Gomme') previous = tool;
		state.tool = tool;
		if (tool !== 'Gomme') state.color = preferred[tool];
		for (const [name, el] of choices) el.setAttribute('aria-pressed', String(name === tool));
		for (const [name, el] of swatches) el.setAttribute('aria-pressed', String(name === state.color && tool !== 'Gomme'));
	};
	for (const tool of ['Stylo', 'Surligneur', 'Gomme'] as const) {
		choices.set(tool, button(tool, () => select(tool)));
	}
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
	const undo = button('Annuler', () => history(false));
	const redo = button('Rétablir', () => history(true));
	state.sync = (canUndo, canRedo) => {
		undo.disabled = !canUndo;
		redo.disabled = !canRedo;
	};
	button('Terminer', toggle).className = 'ink-primary';
	select('Stylo');
	return state;
}
