import { InkError } from './layout';
import { MarkdownView, Notice, Plugin } from 'obsidian';
import { attachInk } from './overlay';

export default class LocalInk extends Plugin {
	private detach?: () => void;

	onload() {
		const stop = () => {
			this.detach?.();
			this.detach = undefined;
			active = undefined;
		};
		this.register(stop);
		let active: MarkdownView | undefined;
		let path: string | undefined;
		const checkView = () => {
			if (!this.detach) return;
			const current = this.app.workspace.getActiveViewOfType(MarkdownView);
			if (!current || current !== active || current.file?.path !== path || current.getMode() !== 'preview') stop();
		};
		this.registerEvent(this.app.workspace.on('active-leaf-change', checkView));
		this.registerEvent(this.app.workspace.on('file-open', checkView));
		this.registerEvent(this.app.workspace.on('layout-change', checkView));
		const toggle = () => {
			if (this.detach) return stop();
			const view = this.app.workspace.getActiveViewOfType(MarkdownView);
			if (!view?.file || view.getMode() !== 'preview') {
				new Notice('Open a Markdown note in reading view.');
				return;
			}
			try {
				active = view;
				path = view.file.path;
				this.detach = attachInk(this.app, view, view.file, stop);
			} catch (error) {
				if (error instanceof InkError) {
					new Notice(error.message, 9000);
					return;
				}
				new Notice('Cannot open local ink. Existing data left untouched.');
			}
		};
		this.addCommand({ id: 'toggle-ink', name: 'Toggle pen overlay', callback: toggle });
		this.addRibbonIcon('pen-tool', 'Toggle pen overlay', toggle);
	}
}
