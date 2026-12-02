export const WHEEL_ZOOM_MODIFIERS = ['shift', 'ctrl', 'alt', 'meta'] as const;

export type WheelZoomModifier = (typeof WHEEL_ZOOM_MODIFIERS)[number];

export const DEFAULT_WHEEL_ZOOM_MODIFIER: WheelZoomModifier = 'shift';

type WheelEventModifiers = Pick<
	WheelEvent,
	'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'
>;

const MODIFIER_EVENT_PROPERTIES: Record<
	WheelZoomModifier,
	keyof WheelEventModifiers
> = {
	shift: 'shiftKey',
	ctrl: 'ctrlKey',
	alt: 'altKey',
	meta: 'metaKey',
};

function isWheelZoomModifier(value: unknown): value is WheelZoomModifier {
	return WHEEL_ZOOM_MODIFIERS.some((modifier) => modifier === value);
}

export function normalizeWheelZoomModifier(value: unknown): WheelZoomModifier {
	return isWheelZoomModifier(value) ? value : DEFAULT_WHEEL_ZOOM_MODIFIER;
}

export function isWheelZoomModifierPressed(
	event: WheelEventModifiers,
	modifier: WheelZoomModifier,
): boolean {
	return event[MODIFIER_EVENT_PROPERTIES[modifier]];
}
