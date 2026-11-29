export class Maid {
	private cleanups: Array<() => void> = [];

	Give(cleanup: () => void) {
		this.cleanups.push(cleanup);
	}

	Destroy() {
		for (const cleanup of this.cleanups.splice(0)) cleanup();
	}
}

export default Maid;
