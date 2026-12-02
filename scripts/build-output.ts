import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const BYTES_PER_KILOBYTE = 1024;
const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export interface BuildEntrySize {
	name: string;
	size: number;
}

export async function getBuildEntrySizes(
	directory: string,
): Promise<BuildEntrySize[]> {
	const entries = await readdir(directory, { withFileTypes: true });
	const sortedEntries = entries.toSorted((first, second) =>
		first.name.localeCompare(second.name),
	);

	return Promise.all(
		sortedEntries.map(async (entry) => ({
			name: entry.name,
			size: await getEntrySize(
				join(directory, entry.name),
				entry.isDirectory(),
			),
		})),
	);
}

export function formatBuildEntrySize({ name, size }: BuildEntrySize): string {
	let formattedSize = size;
	let unitIndex = 0;
	while (
		formattedSize >= BYTES_PER_KILOBYTE &&
		unitIndex < SIZE_UNITS.length - 1
	) {
		formattedSize /= BYTES_PER_KILOBYTE;
		unitIndex += 1;
	}

	const sizeText =
		unitIndex === 0
			? `${size} B`
			: `${formattedSize.toFixed(1)} ${SIZE_UNITS[unitIndex]}`;
	return `${sizeText}\t${name}`;
}

async function getEntrySize(
	path: string,
	isDirectory: boolean,
): Promise<number> {
	if (!isDirectory) return (await stat(path)).size;

	const entries = await readdir(path, { withFileTypes: true });
	const sizes = await Promise.all(
		entries.map((entry) =>
			getEntrySize(join(path, entry.name), entry.isDirectory()),
		),
	);
	return sizes.reduce((total, size) => total + size, 0);
}
