import { describe, expect, test } from 'bun:test';
import {
	formatPlaybackRate,
	steppedPlaybackRate,
} from '../src/content/playback-rate.ts';

describe('steppedPlaybackRate', () => {
	test('goes to the next faster step', () => {
		expect(steppedPlaybackRate(1, 1)).toBe(1.25);
	});

	test('goes to the next slower step', () => {
		expect(steppedPlaybackRate(1, -1)).toBe(0.75);
	});

	test('goes from a rate between steps to the nearest step faster', () => {
		expect(steppedPlaybackRate(1.1, 1)).toBe(1.25);
	});

	test('goes from a rate between steps to the nearest step slower', () => {
		expect(steppedPlaybackRate(1.1, -1)).toBe(1);
	});

	test('stays at the fastest step', () => {
		expect(steppedPlaybackRate(4, 1)).toBe(4);
	});

	test('stays at the slowest step', () => {
		expect(steppedPlaybackRate(0.25, -1)).toBe(0.25);
	});

	test('keeps a rate above the fastest step that the page set', () => {
		expect(steppedPlaybackRate(8, 1)).toBe(8);
	});

	test('comes down from a rate above the fastest step', () => {
		expect(steppedPlaybackRate(8, -1)).toBe(4);
	});
});

describe('formatPlaybackRate', () => {
	test.each([
		[1, '1×'],
		[0.25, '0.25×'],
		[1.5, '1.5×'],
		[4 / 3, '1.33×'],
	])('shows %p as %s', (rate, text) => {
		expect(formatPlaybackRate(rate)).toBe(text);
	});
});
