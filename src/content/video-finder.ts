import {
	type Box,
	boxArea,
	boxCenter,
	type ClippingAncestor,
	intersectBoxes,
	intersectionArea,
	isOpaqueColor,
	visibleBox,
} from './occlusion.ts';
import { isExcludedBySite } from './site-rules.ts';

const MIN_WIDTH = 160;
const MIN_HEIGHT = 90;
const MIN_VISIBLE_SHARE = 0.5;
const MIN_COVERED_SHARE = 0.5;
const PAINT_CONTAINMENT = /\b(?:paint|strict|content)\b/;
const LAYOUT_CONTAINMENT = /\b(?:layout|paint|strict|content)\b/;
const FIXED_CONTAINER_PROPERTIES = [
	'transform',
	'translate',
	'rotate',
	'scale',
	'perspective',
	'filter',
] as const;

interface ViewportPoint {
	readonly x: number;
	readonly y: number;
}

const pageVideos = document.getElementsByTagName('video');

function containsPoint(box: Box, point: ViewportPoint): boolean {
	return (
		point.x >= box.left &&
		point.x <= box.right &&
		point.y >= box.top &&
		point.y <= box.bottom
	);
}

function viewportBox(): Box {
	return {
		left: 0,
		top: 0,
		right: window.innerWidth,
		bottom: window.innerHeight,
	};
}

/**
 * Decorative background players are sometimes left without any source and only
 * show their poster, so there is nothing to control.
 */
function needsControls(video: HTMLVideoElement, rect: DOMRect): boolean {
	return (
		video.currentSrc !== '' &&
		rect.width >= MIN_WIDTH &&
		rect.height >= MIN_HEIGHT &&
		!video.controls &&
		!isExcludedBySite(video) &&
		video.checkVisibility({ opacityProperty: true, visibilityProperty: true })
	);
}

function clipsOverflow(style: CSSStyleDeclaration): boolean {
	return (
		style.overflowX !== 'visible' ||
		style.overflowY !== 'visible' ||
		PAINT_CONTAINMENT.test(style.contain)
	);
}

function containsFixedPositioned(style: CSSStyleDeclaration): boolean {
	return (
		FIXED_CONTAINER_PROPERTIES.some((property) => style[property] !== 'none') ||
		LAYOUT_CONTAINMENT.test(style.contain)
	);
}

/**
 * The root and body are left out: their overflow applies to the viewport, not
 * to their own boxes.
 */
function clippingAncestorsOf(video: HTMLVideoElement): ClippingAncestor[] {
	const ancestors: ClippingAncestor[] = [];
	for (
		let element = video.parentElement;
		element &&
		element !== document.body &&
		element !== document.documentElement;
		element = element.parentElement
	) {
		const style = getComputedStyle(element);
		ancestors.push({
			box: element.getBoundingClientRect(),
			position: style.position,
			clipsOverflow: clipsOverflow(style),
			containsFixedPositioned: containsFixedPositioned(style),
		});
	}
	return ancestors;
}

/**
 * Carousels keep their other slides next to the current one and clip them
 * away, so the video box alone does not show what the user sees.
 */
function visiblePartOf(video: HTMLVideoElement, rect: DOMRect): Box {
	const target = { box: rect, position: getComputedStyle(video).position };
	return visibleBox(target, clippingAncestorsOf(video));
}

function showsPicture(element: Element): boolean {
	return (
		element instanceof HTMLVideoElement &&
		(element.currentSrc !== '' || element.poster !== '')
	);
}

function isOpaqueLayer(layer: Element): boolean {
	const style = getComputedStyle(layer);
	return (
		style.opacity === '1' &&
		layer.checkVisibility({ opacityProperty: true }) &&
		(showsPicture(layer) || isOpaqueColor(style.backgroundColor))
	);
}

function hidesVideo(layer: Element, videoRect: DOMRect): boolean {
	const coveredArea = intersectionArea(
		layer.getBoundingClientRect(),
		videoRect,
	);
	return (
		coveredArea >= MIN_COVERED_SHARE * videoRect.width * videoRect.height &&
		isOpaqueLayer(layer)
	);
}

/**
 * Feeds preload the next video under the current one. Small opaque layers,
 * such as player buttons, and transparent ones, such as Instagram's, do not
 * hide the video. The walk stops at the video or at its first ancestor,
 * because carousels often turn off hit-testing on their videos.
 */
function isOnTopAt(
	video: HTMLVideoElement,
	rect: DOMRect,
	point: ViewportPoint,
): boolean {
	for (const layer of document.elementsFromPoint(point.x, point.y)) {
		if (layer.contains(video)) return true;
		if (hidesVideo(layer, rect)) return false;
	}
	return true;
}

function isControllableAt(
	video: HTMLVideoElement,
	rect: DOMRect,
	point: ViewportPoint,
): boolean {
	return (
		containsPoint(rect, point) &&
		needsControls(video, rect) &&
		containsPoint(visiblePartOf(video, rect), point) &&
		isOnTopAt(video, rect, point)
	);
}

/**
 * Returns null when less than half of the video is in view or a layer hides
 * it.
 */
function controllablePartInView(
	video: HTMLVideoElement,
	rect: DOMRect,
): Box | null {
	if (!needsControls(video, rect)) return null;

	const partInView = intersectBoxes(visiblePartOf(video, rect), viewportBox());
	const isMostlyInView =
		boxArea(partInView) >= MIN_VISIBLE_SHARE * rect.width * rect.height;
	return isMostlyInView && isOnTopAt(video, rect, boxCenter(partInView))
		? partInView
		: null;
}

/**
 * Sites like Instagram cover the video with transparent layers, so the top
 * element under the pointer is often not the video. Compare the pointer with
 * each video's box instead and prefer the smallest match, which is the most
 * specific one.
 */
export function findVideoAt(x: number, y: number): HTMLVideoElement | null {
	const pointer = { x, y };
	let match: HTMLVideoElement | null = null;
	let matchArea = Number.POSITIVE_INFINITY;

	for (const video of pageVideos) {
		const rect = video.getBoundingClientRect();
		const area = rect.width * rect.height;
		if (area >= matchArea || !isControllableAt(video, rect, pointer)) {
			continue;
		}
		match = video;
		matchArea = area;
	}
	return match;
}

/**
 * Keyboard shortcuts act on the video the controls last showed for while it
 * stays in view; otherwise on the largest video in view, such as the current
 * item of a Shorts or Reels feed.
 */
export function findShortcutTarget(
	preferred: HTMLVideoElement | null,
): HTMLVideoElement | null {
	if (
		preferred?.isConnected &&
		controllablePartInView(preferred, preferred.getBoundingClientRect())
	) {
		return preferred;
	}

	let match: HTMLVideoElement | null = null;
	let matchArea = 0;
	for (const video of pageVideos) {
		const rect = video.getBoundingClientRect();
		const partInView = controllablePartInView(video, rect);
		if (!partInView || boxArea(partInView) <= matchArea) continue;
		match = video;
		matchArea = boxArea(partInView);
	}
	return match;
}
