import { describe, expect, test } from 'bun:test';
import {
	boxArea,
	type ClippingAncestor,
	intersectionArea,
	isOpaqueColor,
	visibleBox,
} from '../src/content/occlusion.ts';

const box = { left: 0, top: 0, right: 100, bottom: 50 };

describe('intersectionArea', () => {
	test('returns the area that two overlapping boxes share', () => {
		const other = { left: 50, top: 25, right: 150, bottom: 75 };

		expect(intersectionArea(box, other)).toBe(50 * 25);
	});

	test('returns the inner area when one box contains the other', () => {
		const inner = { left: 10, top: 10, right: 30, bottom: 20 };

		expect(intersectionArea(box, inner)).toBe(20 * 10);
	});

	test('returns zero for boxes that only touch at an edge', () => {
		const neighbour = { left: 100, top: 0, right: 200, bottom: 50 };

		expect(intersectionArea(box, neighbour)).toBe(0);
	});

	test('returns zero for boxes that are apart', () => {
		const distant = { left: 300, top: 300, right: 400, bottom: 400 };

		expect(intersectionArea(box, distant)).toBe(0);
	});
});

describe('boxArea', () => {
	test('returns zero for a box with its right edge left of its left edge', () => {
		expect(boxArea({ left: 50, top: 0, right: 10, bottom: 50 })).toBe(0);
	});
});

describe('isOpaqueColor', () => {
	test.each([
		'rgb(0, 0, 0)',
		'rgba(10, 20, 30, 1)',
		'oklch(0.5 0.1 120)',
		'color(srgb 1 0 0 / 1)',
	])('treats %s as opaque', (color) => {
		expect(isOpaqueColor(color)).toBe(true);
	});

	test.each([
		'transparent',
		'rgba(0, 0, 0, 0)',
		'rgba(255, 255, 255, 0.5)',
		'oklch(0.5 0.1 120 / 0.4)',
	])('treats %s as see-through', (color) => {
		expect(isOpaqueColor(color)).toBe(false);
	});
});

describe('visibleBox', () => {
	const carouselViewport = { left: 400, top: 0, right: 800, bottom: 600 };
	const previousSlide = { left: 0, top: 0, right: 400, bottom: 600 };
	const currentSlide = { left: 400, top: 0, right: 800, bottom: 600 };

	function ancestor(overrides: Partial<ClippingAncestor>): ClippingAncestor {
		return {
			box: carouselViewport,
			position: 'static',
			clipsOverflow: false,
			containsFixedPositioned: false,
			...overrides,
		};
	}

	test('keeps the whole box when no ancestor clips it', () => {
		const target = { box: currentSlide, position: 'static' };

		expect(visibleBox(target, [ancestor({})])).toEqual(currentSlide);
	});

	test('leaves nothing of a carousel slide outside the clipping viewport', () => {
		const target = { box: previousSlide, position: 'static' };
		const visible = visibleBox(target, [ancestor({ clipsOverflow: true })]);

		expect(boxArea(visible)).toBe(0);
	});

	test('keeps a slide inside the clipping viewport', () => {
		const target = { box: currentSlide, position: 'static' };

		expect(visibleBox(target, [ancestor({ clipsOverflow: true })])).toEqual(
			currentSlide,
		);
	});

	test('lets an absolute box escape a clipping ancestor that is static', () => {
		const target = { box: previousSlide, position: 'absolute' };

		expect(visibleBox(target, [ancestor({ clipsOverflow: true })])).toEqual(
			previousSlide,
		);
	});

	test('clips an absolute box by its positioned ancestor', () => {
		const target = { box: previousSlide, position: 'absolute' };
		const visible = visibleBox(target, [
			ancestor({ clipsOverflow: true, position: 'relative' }),
		]);

		expect(boxArea(visible)).toBe(0);
	});

	test('clips again above the containing block of an absolute box', () => {
		const target = { box: previousSlide, position: 'absolute' };
		const visible = visibleBox(target, [
			ancestor({ position: 'relative', box: previousSlide }),
			ancestor({ clipsOverflow: true }),
		]);

		expect(boxArea(visible)).toBe(0);
	});

	test('lets a fixed box escape a positioned clipping ancestor', () => {
		const target = { box: previousSlide, position: 'fixed' };

		expect(
			visibleBox(target, [
				ancestor({ clipsOverflow: true, position: 'relative' }),
			]),
		).toEqual(previousSlide);
	});

	test('clips a fixed box by a transformed clipping ancestor', () => {
		const target = { box: previousSlide, position: 'fixed' };
		const visible = visibleBox(target, [
			ancestor({ clipsOverflow: true, containsFixedPositioned: true }),
		]);

		expect(boxArea(visible)).toBe(0);
	});
});
