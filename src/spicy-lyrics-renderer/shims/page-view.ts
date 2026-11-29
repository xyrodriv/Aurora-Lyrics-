export let PageContainer: HTMLElement | null = null;
export let IsCardMode = false;

export function setPageContainer(element: HTMLElement | null) {
	PageContainer = element;
}

export const GetPageRoot = () => PageContainer;

export const PageView = {
	Open() {},
	Destroy() {},
	AppendViewControls() {},
	IsOpened: false,
	IsTippyCapable: false,
};
