export default class Logger {
	constructor(private readonly scope: string) {}
	debug(...args: unknown[]) {
		console.debug(`[${this.scope}]`, ...args);
	}
	log(...args: unknown[]) {
		console.log(`[${this.scope}]`, ...args);
	}
	warn(...args: unknown[]) {
		console.warn(`[${this.scope}]`, ...args);
	}
	error(...args: unknown[]) {
		console.error(`[${this.scope}]`, ...args);
	}
}

export { Logger };
