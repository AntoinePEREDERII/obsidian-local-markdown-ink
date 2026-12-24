import { InkError } from './layout';
import { MarkdownView, Notice, Plugin } from 'obsidian';
import { attachInk } from './overlay';

export default class LocalInk extends Plugin {
	onload() {
		const workspace = this.app.workspace;
		let active: MarkdownView | undefined;
		let path: string | undefined;
		let overlay: ReturnType<typeof attachInk> | undefined;
		let writing = false;
		let unloaded = false;
		let frame: number | undefined;
		const stop = () => {
			overlay?.detach();
			overlay = undefined;
			active = undefined;
			writing = false;
		};
		const update = (action: 'refresh' | 'toggle' | 'palette' = 'refresh') => {
			if (unloaded) return;
			const view = workspace.getActiveViewOfType(MarkdownView);
			if (!view?.file || view.getMode() !== 'preview') {
				stop();
				if (action !== 'refresh') new Notice('Open a Markdown note in reading view.');
				return;
			}
			const same = active === view && path === view.file.path;
			if (same && action === 'refresh') return;
			if (same && writing && action === 'palette') {
				overlay?.togglePalette();
				return;
			}
			const enable = action !== 'refresh' && !(same && writing);
			stop();
			try {
				overlay = attachInk(this.app, view, view.file, stop, enable, () => update('toggle'));
				active = view;
				path = view.file.path;
				writing = enable;
			} catch (error) {
				if (error instanceof InkError) new Notice(error.message, 9000);
				else if (action !== 'refresh') new Notice('Cannot open local ink. Existing data left untouched.');
			}
		};
		// Let Obsidian mount the reading view before measuring its dimensions.
		const schedule = () => {
			if (unloaded || frame !== undefined) return;
			frame = window.requestAnimationFrame(() => {
				frame = undefined;
				update();
			});
		};
		this.register(() => {
			unloaded = true;
			if (frame !== undefined) window.cancelAnimationFrame(frame);
			stop();
		});
		this.registerEvent(workspace.on('active-leaf-change', schedule));
		this.registerEvent(workspace.on('file-open', schedule));
		this.registerEvent(workspace.on('layout-change', schedule));
		workspace.onLayoutReady(schedule);
		const toggle = () => update('toggle');
		// Local iPadOS Shortcut entry point. Never interpret a URL as a file or tool command.
		this.registerObsidianProtocolHandler('local-ink-palette', () => update('palette'));
		this.addCommand({ id: 'toggle-ink', name: 'Toggle pen overlay', callback: toggle });
		this.addRibbonIcon('pen-tool', 'Toggle pen overlay', toggle);
	}
}
