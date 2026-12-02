import { describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	formatBuildEntrySize,
	getBuildEntrySizes,
} from '../scripts/build-output.ts';

describe('getBuildEntrySizes', () => {
	test('returns sorted file and recursive folder sizes', async () => {
		const directory = await mkdtemp(join(tmpdir(), 'video-controls-build-'));
		try {
			await writeFile(join(directory, 'content.js'), 'abc');
			await mkdir(join(directory, 'settings'));
			await writeFile(join(directory, 'settings', 'settings.js'), '12345');

			expect(await getBuildEntrySizes(directory)).toEqual([
				{ name: 'content.js', size: 3 },
				{ name: 'settings', size: 5 },
			]);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
});

describe('formatBuildEntrySize', () => {
	test('formats kilobytes for the build summary', () => {
		expect(formatBuildEntrySize({ name: 'content.js', size: 1024 })).toBe(
			'1.0 KB\tcontent.js',
		);
	});
});
