// Keep the original tuple so InkDiag and the first prototype remain readable.
type Layout = [number, number, number, number, string];

export class InkError extends Error {}

function isLayout(value: unknown): value is Layout {
	return Array.isArray(value) && value.length === 5 &&
		value.slice(0, 4).every(Number.isFinite) && typeof value[4] === 'string';
}

export function checkLayout(saved: unknown, current: Layout, allowEdit = false): boolean {
	let previous: unknown;
	try {
		if (typeof saved === 'string') previous = JSON.parse(saved);
	} catch {
		throw new InkError('D3 · Format de page illisible. Traits conservés.');
	}
	if (!isLayout(previous)) throw new InkError('D3 · Format de page inconnu. Traits conservés.');
	const [mtime, size, width, , font] = previous;
	const edited = mtime !== current[0] || size !== current[1];
	if (edited && !allowEdit) {
		throw new InkError('D3 · Date ou taille de la note modifiée. Traits conservés et masqués.');
	}
	// scrollHeight can track the viewport on short notes, even without text reflow.
	if (width !== current[2]) {
		throw new InkError(`D3 · Largeur actuelle ${current[2]} px. Reviens à ${width} px (orientation, volets).`);
	}
	if (font !== current[4]) {
		throw new InkError('D3 · Rétablis la taille de police utilisée pendant le dessin.');
	}
	return edited;
}

export type { Layout };
