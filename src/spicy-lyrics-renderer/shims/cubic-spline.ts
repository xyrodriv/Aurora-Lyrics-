/**
 * Spicy imports `cubic-spline` v3.0.3 (MIT). This is that package's natural
 * cubic spline: second derivative zero at both ends, tangents solved once.
 * A Catmull-Rom / finite-difference Hermite looks similar but does not
 * overshoot the control points, which flattened Spicy's word lift from
 * -0.0372em to -0.0167em and delayed its peak from 60% to 90% of the word.
 */
export default class Spline {
	private readonly xs: number[];
	private readonly ys: number[];
	private readonly ks: number[];

	constructor(xs: number[], ys: number[]) {
		this.xs = xs;
		this.ys = ys;
		this.ks = this.solveTangents();
	}

	private solveTangents(): number[] {
		const { xs, ys } = this;
		const n = xs.length - 1;
		const a = new Array<number>(n + 1).fill(0);
		const b = new Array<number>(n + 1).fill(0);
		const c = new Array<number>(n + 1).fill(0);
		const r = new Array<number>(n + 1).fill(0);

		for (let i = 1; i < n; i++) {
			const hPrev = xs[i] - xs[i - 1];
			const hNext = xs[i + 1] - xs[i];
			a[i] = 1 / hPrev;
			b[i] = 2 * (1 / hPrev + 1 / hNext);
			c[i] = 1 / hNext;
			r[i] =
				3 *
				((ys[i] - ys[i - 1]) / (hPrev * hPrev) +
					(ys[i + 1] - ys[i]) / (hNext * hNext));
		}

		const firstH = xs[1] - xs[0];
		a[0] = 1 / firstH;
		b[0] = 2 / firstH;
		c[0] = 1 / firstH;
		r[0] = (3 * (ys[1] - ys[0])) / (firstH * firstH);

		const lastH = xs[n] - xs[n - 1];
		a[n] = 1 / lastH;
		b[n] = 2 / lastH;
		c[n] = 0;
		r[n] = (3 * (ys[n] - ys[n - 1])) / (lastH * lastH);

		for (let i = 1; i <= n; i++) {
			const m = a[i] / b[i - 1];
			b[i] -= m * c[i - 1];
			r[i] -= m * r[i - 1];
		}

		const ks = new Array<number>(n + 1).fill(0);
		ks[n] = r[n] / b[n];
		for (let i = n - 1; i >= 0; i--) {
			ks[i] = (r[i] - c[i] * ks[i + 1]) / b[i];
		}
		return ks;
	}

	at(value: number): number {
		const { xs, ys, ks } = this;
		if (value <= xs[0]) return ys[0];
		if (value >= xs[xs.length - 1]) return ys[ys.length - 1];

		let index = 0;
		while (index < xs.length - 2 && value > xs[index + 1]) index++;
		const x0 = xs[index];
		const x1 = xs[index + 1];
		const width = x1 - x0 || 1;
		const t = (value - x0) / width;
		const rise = ys[index + 1] - ys[index];
		const from = ks[index] * width - rise;
		const to = -ks[index + 1] * width + rise;
		return (
			(1 - t) * ys[index] +
			t * ys[index + 1] +
			t * (1 - t) * (from * (1 - t) + to * t)
		);
	}
}
