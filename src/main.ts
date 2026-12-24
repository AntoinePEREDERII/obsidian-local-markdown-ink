import { InkError } from './layout';
import { MarkdownView, Notice, Plugin } from 'obsidian';
import { attachInk } from './overlay';

export default class LocalInk extends Plugin {
	private detach?: () => void;

	onload() {
		const stop = () => {
			this.detach?.();
			this.detach = undefined;
		};
		this.register(stop);
		this.registerEvent(this.app.workspace.on('active-leaf-change', stop));
		this.registerEvent(this.app.workspace.on('file-open', stop));
		this.registerEvent(this.app.workspace.on('layout-change', stop));
		this.addCommand({
			id: 'toggle-ink',
			name: 'Toggle pen overlay',
			callback: () => {
				if (this.detach) return stop();
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view?.file || view.getMode() !== 'preview') {
					new Notice('Open a Markdown note in reading view.');
					return;
				}
				try {
					this.detach = attachInk(this.app, view, view.file, stop);
				} catch (error) {
					if (error instanceof InkError) {
						new Notice(error.message, 9000);
						return;
					}
					new Notice('Cannot open local ink. Existing data left untouched.');
				}
			},
		});
	}
}
