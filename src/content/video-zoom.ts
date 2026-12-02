const ZOOM_SENSITIVITY = 0.002;

export interface VideoZoomTransform {
	scale: number;
	x: number;
	y: number;
}

interface ZoomPoint {
	x: number;
	y: number;
}

interface VideoOrigin {
	left: number;
	top: number;
}

interface ZoomTransformInput {
	current: VideoZoomTransform;
	origin: VideoOrigin;
	pointer: ZoomPoint;
	deltaY: number;
}

export interface VideoZoomRect {
	left: number;
	top: number;
	right: number;
	bottom: number;
	width: number;
	height: number;
}

interface VideoZoomState {
	originalTransform: string;
	originalTransformOrigin: string;
	baseTransform: string;
	transform: VideoZoomTransform;
}

const videoZoomStates = new WeakMap<HTMLVideoElement, VideoZoomState>();

export function unzoomedVideoRect(
	rect: Pick<VideoZoomRect, 'left' | 'top' | 'width' | 'height'>,
	transform: VideoZoomTransform,
): VideoZoomRect {
	const left = rect.left - transform.x;
	const top = rect.top - transform.y;
	const width = rect.width / transform.scale;
	const height = rect.height / transform.scale;
	return {
		left,
		top,
		right: left + width,
		bottom: top + height,
		width,
		height,
	};
}

export function unzoomedVideoBounds(
	video: HTMLVideoElement,
): Pick<VideoZoomRect, 'left' | 'top' | 'right' | 'bottom'> {
	const rect = video.getBoundingClientRect();
	const state = videoZoomStates.get(video);
	return state ? unzoomedVideoRect(rect, state.transform) : rect;
}

export function zoomTransformAtPointer({
	current,
	origin,
	pointer,
	deltaY,
}: ZoomTransformInput): VideoZoomTransform {
	if (deltaY === 0) return current;

	const scale = Math.max(
		1,
		current.scale * Math.exp(-deltaY * ZOOM_SENSITIVITY),
	);
	if (scale === 1) return { scale: 1, x: 0, y: 0 };

	const localX = (pointer.x - origin.left - current.x) / current.scale;
	const localY = (pointer.y - origin.top - current.y) / current.scale;
	return {
		scale,
		x: pointer.x - origin.left - localX * scale,
		y: pointer.y - origin.top - localY * scale,
	};
}

function baseTransformFor(video: HTMLVideoElement): string {
	const style = getComputedStyle(video);
	if (style.transform === 'none') return '';

	const [originX = '0px', originY = '0px'] = style.transformOrigin.split(' ');
	return `translate(${originX}, ${originY}) ${style.transform} translate(-${originX}, -${originY})`;
}

function createVideoZoomState(video: HTMLVideoElement): VideoZoomState {
	return {
		originalTransform: video.style.transform,
		originalTransformOrigin: video.style.transformOrigin,
		baseTransform: baseTransformFor(video),
		transform: { scale: 1, x: 0, y: 0 },
	};
}

function restoreVideoStyles(
	video: HTMLVideoElement,
	state: VideoZoomState,
): void {
	video.style.transform = state.originalTransform;
	video.style.transformOrigin = state.originalTransformOrigin;
	videoZoomStates.delete(video);
}

export function zoomVideoAtPointer(
	video: HTMLVideoElement,
	pointer: ZoomPoint,
	deltaY: number,
): void {
	const state = videoZoomStates.get(video) ?? createVideoZoomState(video);
	const rect = video.getBoundingClientRect();
	const origin = {
		left: rect.left - state.transform.x,
		top: rect.top - state.transform.y,
	};
	const transform = zoomTransformAtPointer({
		current: state.transform,
		origin,
		pointer,
		deltaY,
	});

	if (transform.scale === 1) {
		if (videoZoomStates.has(video)) restoreVideoStyles(video, state);
		return;
	}

	state.transform = transform;
	videoZoomStates.set(video, state);
	video.style.transformOrigin = '0 0';
	video.style.transform = `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale}) ${state.baseTransform}`;
}

const KEYBOARD_ZOOM_STEP = 100;

export function zoomVideoInAtPointer(
	video: HTMLVideoElement,
	pointer: ZoomPoint,
): void {
	zoomVideoAtPointer(video, pointer, -KEYBOARD_ZOOM_STEP);
}

export function zoomVideoOutAtPointer(
	video: HTMLVideoElement,
	pointer: ZoomPoint,
): void {
	zoomVideoAtPointer(video, pointer, KEYBOARD_ZOOM_STEP);
}
