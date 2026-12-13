export interface Box {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export interface PositionedBox {
	readonly box: Box;
	readonly position: string;
}

export interface ClippingAncestor extends PositionedBox {
	readonly clipsOverflow: boolean;
	readonly containsFixedPositioned: boolean;
}

const ALPHA_PATTERN = /(?:rgba\(.*,|\/)\s*([\d.]+)\s*\)$/;
const FULL_ALPHA = 1;

export function boxArea(box: Box): number {
	return Math.max(box.right - box.left, 0) * Math.max(box.bottom - box.top, 0);
}

export function intersectBoxes(first: Box, second: Box): Box {
	return {
		left: Math.max(first.left, second.left),
		top: Math.max(first.top, second.top),
		right: Math.min(first.right, second.right),
		bottom: Math.min(first.bottom, second.bottom),
	};
}

export function intersectionArea(first: Box, second: Box): number {
	return boxArea(intersectBoxes(first, second));
}

export function boxCenter(box: Box): { x: number; y: number } {
	return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

export function isOpaqueColor(color: string): boolean {
	if (color === 'transparent') return false;
	const alpha = ALPHA_PATTERN.exec(color)?.[1];
	return alpha === undefined || Number(alpha) >= FULL_ALPHA;
}

/**
 * An ancestor clips a box only when it is on the box's chain of containing
 * blocks: absolute boxes skip static ancestors and fixed boxes skip all but
 * transformed ones.
 */
function isContainingBlockFor(
	position: string,
	ancestor: ClippingAncestor,
): boolean {
	switch (position) {
		case 'fixed':
			return ancestor.containsFixedPositioned;
		case 'absolute':
			return ancestor.position !== 'static' || ancestor.containsFixedPositioned;
		default:
			return true;
	}
}

/** Ancestors are ordered from the parent up. */
export function visibleBox(
	target: PositionedBox,
	ancestors: readonly ClippingAncestor[],
): Box {
	let visible = target.box;
	let position = target.position;
	for (const ancestor of ancestors) {
		if (!isContainingBlockFor(position, ancestor)) continue;
		if (ancestor.clipsOverflow) visible = intersectBoxes(visible, ancestor.box);
		position = ancestor.position;
	}
	return visible;
}
