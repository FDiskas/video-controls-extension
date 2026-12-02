import {
	normalizeWheelZoomModifier,
	type WheelZoomModifier,
} from './zoom-settings.ts';

const STORAGE_KEY = 'wheelZoomModifier';

export async function loadWheelZoomModifier(): Promise<WheelZoomModifier> {
	const stored = await chrome.storage.sync.get(STORAGE_KEY);
	return normalizeWheelZoomModifier(stored[STORAGE_KEY]);
}

export function saveWheelZoomModifier(
	modifier: WheelZoomModifier,
): Promise<void> {
	return chrome.storage.sync.set({ [STORAGE_KEY]: modifier });
}

export function watchWheelZoomModifier(
	onChange: (modifier: WheelZoomModifier) => void,
): void {
	chrome.storage.onChanged.addListener((changes, areaName) => {
		const change = changes[STORAGE_KEY];
		if (areaName === 'sync' && change) {
			onChange(normalizeWheelZoomModifier(change.newValue));
		}
	});
}
