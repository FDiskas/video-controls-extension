import { describe, expect, test } from 'bun:test';
import {
	unzoomedVideoRect,
	zoomTransformAtPointer,
} from '../src/content/video-zoom.ts';

const origin = { left: 100, top: 50 };

describe('zoomTransformAtPointer', () => {
	test('keeps the pointer position fixed while zooming in', () => {
		const transform = zoomTransformAtPointer({
			current: { scale: 1, x: 0, y: 0 },
			origin,
			pointer: { x: 200, y: 150 },
			deltaY: -100,
		});

		expect(transform.scale).toBeGreaterThan(1);
		expect(
			transform.x + origin.left + (200 - origin.left) * transform.scale,
		).toBeCloseTo(200);
		expect(
			transform.y + origin.top + (150 - origin.top) * transform.scale,
		).toBeCloseTo(150);
	});

	test('does not cap zoom-in scale', () => {
		const transform = zoomTransformAtPointer({
			current: { scale: 1, x: 0, y: 0 },
			origin,
			pointer: { x: 200, y: 150 },
			deltaY: -5000,
		});

		expect(transform.scale).toBeGreaterThan(1000);
	});

	test('returns to the original scale after zooming out', () => {
		const zoomed = zoomTransformAtPointer({
			current: { scale: 1, x: 0, y: 0 },
			origin,
			pointer: { x: 200, y: 150 },
			deltaY: -100,
		});
		const transform = zoomTransformAtPointer({
			current: zoomed,
			origin,
			pointer: { x: 200, y: 150 },
			deltaY: 10000,
		});

		expect(transform).toEqual({ scale: 1, x: 0, y: 0 });
	});

	test('keeps a new pointer position fixed during later zoom changes', () => {
		const current = zoomTransformAtPointer({
			current: { scale: 1, x: 0, y: 0 },
			origin,
			pointer: { x: 200, y: 150 },
			deltaY: -100,
		});
		const pointer = { x: 250, y: 100 };
		const transform = zoomTransformAtPointer({
			current,
			origin,
			pointer,
			deltaY: -100,
		});

		const localX = (pointer.x - origin.left - current.x) / current.scale;
		const localY = (pointer.y - origin.top - current.y) / current.scale;
		expect(transform.x + origin.left + localX * transform.scale).toBeCloseTo(
			pointer.x,
		);
		expect(transform.y + origin.top + localY * transform.scale).toBeCloseTo(
			pointer.y,
		);
	});
});

describe('unzoomedVideoRect', () => {
	test('restores the original size while keeping the video translation', () => {
		const rect = unzoomedVideoRect(
			{ left: 50, top: 30, width: 400, height: 200 },
			{ scale: 2, x: -50, y: -20 },
		);

		expect(rect).toEqual({
			left: 100,
			top: 50,
			right: 300,
			bottom: 150,
			width: 200,
			height: 100,
		});
	});
});
