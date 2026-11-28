type Callback = (data: unknown) => void;

const listeners = new Map<number, { name: string; callback: Callback }>();
let nextId = 1;

const Event = {
	listen(name: string, callback: Callback) {
		const id = nextId++;
		listeners.set(id, { name, callback });
		return id;
	},
	unListen(id: number) {
		listeners.delete(id);
	},
	evoke(name: string, data: unknown) {
		for (const entry of [...listeners.values()]) {
			if (entry.name === name) entry.callback(data);
		}
	},
};

const Global = {
	Event,
	Saves: { shift_key_pressed: false } as Record<string, unknown>,
	SetScope() {},
};

export default Global;
