export type SpeedDirection = 1 | -1;

const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3, 4] as const;
const SHOWN_DECIMALS = 2;

/** A rate the page set outside the steps stays until the user moves inward. */
export function steppedPlaybackRate(
	current: number,
	direction: SpeedDirection,
): number {
	const next =
		direction === 1
			? PLAYBACK_RATES.find((rate) => rate > current)
			: PLAYBACK_RATES.findLast((rate) => rate < current);
	return next ?? current;
}

export function formatPlaybackRate(rate: number): string {
	return `${Number(rate.toFixed(SHOWN_DECIMALS))}×`;
}
