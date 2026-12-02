import { describe, expect, test } from 'bun:test';
import {
	DEFAULT_WHEEL_ZOOM_MODIFIER,
	isWheelZoomModifierPressed,
	normalizeWheelZoomModifier,
} from '../src/shared/zoom-settings.ts';

describe('normalizeWheelZoomModifier', () => {
	test('uses Shift by default', () => {
		expect(normalizeWheelZoomModifier(undefined)).toBe(
			DEFAULT_WHEEL_ZOOM_MODIFIER,
		);
	});

	test('keeps a supported modifier value', () => {
		expect(normalizeWheelZoomModifier('meta')).toBe('meta');
	});

	test('rejects unknown modifier values', () => {
		expect(normalizeWheelZoomModifier('invalid')).toBe('shift');
	});
});

describe('isWheelZoomModifierPressed', () => {
	test('detects the selected modifier key', () => {
		expect(
			isWheelZoomModifierPressed(
				{ shiftKey: false, ctrlKey: true, altKey: false, metaKey: false },
				'ctrl',
			),
		).toBe(true);
	});

	test('does not accept another modifier key', () => {
		expect(
			isWheelZoomModifierPressed(
				{ shiftKey: true, ctrlKey: false, altKey: false, metaKey: false },
				'ctrl',
			),
		).toBe(false);
	});
});
