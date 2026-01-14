import '@/style.css'
import { Solitaire, type SolitairePosition } from '@/solitaire'
import { renderSolitaireState, SolitaireView } from '@/solitaireView';

function getDevicePixelContentBoxSize(entry: ResizeObserverEntry) {
	if (!entry.devicePixelContentBoxSize) {
		// fallback for safari
		return {
			width: entry.contentBoxSize[0].inlineSize * devicePixelRatio,
			height: entry.contentBoxSize[0].blockSize * devicePixelRatio,
		};
	}

	return {
		width: entry.devicePixelContentBoxSize[0].inlineSize,
		height: entry.devicePixelContentBoxSize[0].blockSize,
	};
}

function HSVtoRGB(h, s, v) {
	var r, g, b, i, f, p, q, t;
	if (arguments.length === 1) {
		s = h.s, v = h.v, h = h.h;
	}
	i = Math.floor(h * 6);
	f = h * 6 - i;
	p = v * (1 - s);
	q = v * (1 - f * s);
	t = v * (1 - (1 - f) * s);
	switch (i % 6) {
		case 0: r = v, g = t, b = p; break;
		case 1: r = q, g = v, b = p; break;
		case 2: r = p, g = v, b = t; break;
		case 3: r = p, g = q, b = v; break;
		case 4: r = t, g = p, b = v; break;
		case 5: r = v, g = p, b = q; break;
	}
	return { r: r, g: g, b: b };
}

function HSVtoRGBStyle(h, s, v) {
	const { r, g, b } = HSVtoRGB(h, s, v);
	return `rgb(${r * 255}, ${g * 255}, ${b * 255})`;
}

interface Game {
	canvas: HTMLCanvasElement;
	context: CanvasRenderingContext2D;
	gameToWindowTransform?: DOMMatrixReadOnly;
	windowToGameTransform?: DOMMatrixReadOnly;
	solitaire: Solitaire;
	solitaireView: SolitaireView;
	lastTimestamp?: DOMHighResTimeStamp;
	elapsed?: number;
}

const setViewBox = (game: Game, logicalWidth: number, logicalHeight: number) => {
	const ctx: CanvasRenderingContext2D = game.context;
	const canvas: HTMLCanvasElement = game.canvas;

	const canvasScaleX = canvas.width / logicalWidth;
	const canvasScaleY = canvas.height / logicalHeight;

	let originX = 0, originY = 0, viewScale = 1;

	if (canvasScaleX < canvasScaleY) {
		viewScale = canvasScaleX;
		originY = (canvas.height / 2) - (viewScale * logicalHeight / 2);
	} else {
		viewScale = canvasScaleY;
		originX = (canvas.width / 2) - (viewScale * logicalWidth / 2);
	}

	const x1 = originX, y1 = originY;
	const x2 = originX + logicalWidth * viewScale, y2 = originY + logicalHeight * viewScale;
	ctx.beginPath();
	ctx.moveTo(x1, y1);
	ctx.lineTo(x2, y1);
	ctx.lineTo(x2, y2);
	ctx.lineTo(x1, y2);
	ctx.lineTo(x1, y1);
	ctx.clip();

	ctx.setTransform(
		viewScale, 0,    // X Axis dir & scale in pixels
		0, viewScale,    // Y Axis dir & scale in pixels
		originX, originY // origin in pixels
	);


	game.gameToWindowTransform = ctx.getTransform();
	game.windowToGameTransform = game.gameToWindowTransform.inverse();
}

async function init() {
	var canvas = document.querySelector("#canvas") as HTMLCanvasElement;

	canvas.width = canvas.width * window.devicePixelRatio;
	canvas.height = canvas.height * window.devicePixelRatio;
	canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

	const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

	const resizeObserver = new ResizeObserver(([entry]) => {
		const { width, height } = getDevicePixelContentBoxSize(entry);
		canvas.width = width;
		canvas.height = height;
		setViewBox(game, 1280, 720);
	})
	resizeObserver.observe(canvas);

	const solitaire = new Solitaire();
	const game: Game = {
		canvas: canvas,
		context: ctx,
		solitaire: solitaire,
		solitaireView: new SolitaireView(solitaire),
		elapsed: 0,
	};
	globalThis.game = game;

	window.onclick = (ev) => {
		const point = new DOMPointReadOnly(ev.x, ev.y);
		const gamePoint = point.matrixTransform(game.windowToGameTransform);
		if (gamePoint.x >= 0 && gamePoint.y >= 0 && gamePoint.x < 1280 && gamePoint.y < 720) {
			console.log(`click ${gamePoint.x.toFixed()}, ${gamePoint.y.toFixed()}`);
		}
	}
	var newGameButton = document.querySelector('#newgame') as HTMLButtonElement;
	newGameButton.onclick = (ev) => {
		game.solitaire = new Solitaire();
		game.solitaireView = new SolitaireView(game.solitaire);
		game.solitaire.tryApplyCommand({ type: 'deal' });
	}

	var drawButton = document.querySelector("#draw") as HTMLButtonElement;
	drawButton.onclick = (ev) => {
		game.solitaire.drawCards();
	}

	game.solitaire.tryApplyCommand({ type: 'deal' });

	requestAnimationFrame((timestamp) => frame(game, timestamp));
}

function frame(game: Game, timestamp?: DOMHighResTimeStamp) {
	requestAnimationFrame((timestamp) => frame(game, timestamp));


	if (timestamp == undefined) {
		return;
	}

	var firstFrame = false;
	if (!game.lastTimestamp) {
		game.lastTimestamp = timestamp;
		firstFrame = true;
	}

	const deltaTime = timestamp - game.lastTimestamp;
	game.elapsed += deltaTime / 1000;

	game.lastTimestamp = timestamp;

	const h = game.elapsed / 8;

	// game.context.fillStyle = 'black';
	// game.context.fillRect(0, 0, game.canvas.width, game.canvas.height);


	// game.context.setTransform(game.canvas.width / 1280, 0, 0, game.canvas.height / 720, 0, 0);

	game.context.fillStyle = HSVtoRGBStyle(0.6, 0.3, 0.5);
	game.context.fillRect(0, 0, 1280, 720);

	game.context.strokeStyle = HSVtoRGBStyle(1, 0, 1);
	game.context.lineWidth = 1;
	game.context.beginPath();
	game.context.moveTo(640, 0);
	game.context.lineTo(640, 720);
	game.context.stroke();
	game.context.beginPath();
	game.context.moveTo(0, 360);
	game.context.lineTo(1280, 360);
	game.context.stroke();

	game.context.font = "24px verdana"
	game.context.textBaseline = 'top'
	game.context.fillStyle = HSVtoRGBStyle(h + 0.5, 1, 1);
	// game.context.fillText(`Time: ${game.elapsed}`, 2, 2);



	// game.solitaireView.render(game.context);
	renderSolitaireState(game.context, game.solitaire.state);
	// game.solitaire.render(game.context);
}

await init();

function getCardAtPosition(position: SolitairePosition) {
	return globalThis.game.solitaire.getCardAtPosition(position);
}

globalThis.getCardAtPosition = getCardAtPosition;
globalThis.getFirstMoveable = (index) => globalThis.game.solitaire.getFirstMoveableCardIndex(index);
