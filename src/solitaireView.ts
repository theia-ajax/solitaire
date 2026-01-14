import { type Card, type CardSuite, type CardValue, type Solitaire, type SolitaireState } from '@/solitaire'

const cardWidth = 110;
const cardHeight = cardWidth * 1.4;
const targetStacksOffset = {
	x: 40,
	y: 22,
}
const targetStacksSpacing = cardHeight + 20;

const deckOffset = {
	x: targetStacksOffset.x + 160,
	y: targetStacksOffset.y + 25,
}
const deckSpacing = 4;

const playStacksOffset = {
	x: deckOffset.x,
	y: deckOffset.y + targetStacksSpacing,
}
const playStackSpacing = {
	x: cardWidth + 36,
	y: 32,
}

const poolCardsOffset = {
	x: deckOffset.x + 160,
	y: deckOffset.y,
}
const poolCardsSpacing = 32;

function suiteChar(suite: CardSuite) {
	const suiteChars: Record<CardSuite, string> = {
		clubs: '♣',
		hearts: '♥',
		spades: '♠',
		diamonds: '♦'
	};
	return suiteChars[suite];
}

function valueAndSuite(card: Card) {
	const valueChars: Record<CardValue, string> = {
		ace: 'A',
		['2']: '2',
		['3']: '3',
		['4']: '4',
		['5']: '5',
		['6']: '6',
		['7']: '7',
		['8']: '8',
		['9']: '9',
		['10']: '10',
		jack: 'J',
		queen: 'Q',
		king: 'K'
	};

	const value = valueChars[card.value];
	const suite = suiteChar(card.suite);
	return {
		value,
		suite
	};
}

function formatCard(card: Card) {
	const { value, suite } = valueAndSuite(card);
	return `${value}${suite}`
}

function renderHiddenCard(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number) {
	const w = cardWidth;
	const h = cardHeight;
	ctx.fillStyle = 'rgb(255, 0, 0)';
	ctx.fillRect(x, y, w, h);
	ctx.strokeStyle = 'rgb(255, 255, 255)';
	ctx.lineWidth = h * 0.02;
	ctx.strokeRect(x + ctx.lineWidth / 2, y + ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
}

interface RenderCardParams {
	orientation?: 'horizontal' | 'vertical';
	fillStyle?: string;
	strokeStyle?: string;
}

function renderCard(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, params?: RenderCardParams) {
	const w = cardWidth;
	const h = cardHeight;


	ctx.fillStyle = params?.fillStyle ?? 'rgb(255, 255, 255)';
	ctx.fillRect(x, y, w, h);
	ctx.strokeStyle = params?.strokeStyle ?? 'rgb(0, 0, 0)';
	ctx.lineWidth = 2;
	ctx.strokeRect(x + ctx.lineWidth / 2, y + ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);

	ctx.font = "36px Roboto";
	if (card.suite == 'hearts' || card.suite == 'diamonds') {
		ctx.fillStyle = 'rgb(220, 0, 0)';
	} else {
		ctx.fillStyle = 'rgb(0, 0, 0)';
	}

	const orientation = params?.orientation ?? 'vertical';

	switch (orientation) {
		default:
		case 'horizontal': {
			const str = formatCard(card);
			ctx.fillText(str, x + 2, y + 2);
			break;
		}
		case 'vertical': {
			const { value, suite } = valueAndSuite(card);
			ctx.fillText(value, x + 2, y + 2);
			ctx.fillText(suite, x + 2, y + 30);
			break;
		}
	}
}

function renderEmptySlot(ctx: CanvasRenderingContext2D, x: number, y: number) {
	const w = cardWidth;
	const h = cardHeight;

	ctx.fillStyle = 'rgb(100, 100, 100)';
	ctx.fillRect(x, y, w, h);
	ctx.strokeStyle = 'rgb(0, 0, 0)';
	ctx.lineWidth = 2;
	ctx.strokeRect(x + ctx.lineWidth / 2, y + ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
}

function deckCardsToRender(solitaire: SolitaireState) {
	return Math.max(Math.floor(solitaire.deck.length / 4.1), 1);
}

interface CardView {
	card: Card;
	position: { x: number, y: number };
}

export class SolitaireView {
	solitaire: Solitaire;

	constructor(solitaire: Solitaire) {
		this.solitaire = solitaire;
	}

	render(ctx: CanvasRenderingContext2D) {
		const solitaire = this.solitaire;

		// render empty slots
		{
			renderEmptySlot(ctx, deckOffset.x, deckOffset.y);
			for (var playStackIndex in solitaire.play) {
				renderEmptySlot(ctx, playStacksOffset.x + playStackSpacing.x * parseInt(playStackIndex), playStacksOffset.y);
			}
			var targetIndex = 0;
			solitaire.target.forEach((stack, key) => {
				renderEmptySlot(ctx, targetStacksOffset.x, targetStacksOffset.y + targetIndex * targetStacksSpacing);
				targetIndex++;
			});
		}

		// Render cards in deck
		{
			if (solitaire.deck.length > 0) {
				for (var i = 0; i < deckCardsToRender(this.solitaire.state); i++) {
					renderHiddenCard(ctx, null, deckOffset.x, deckOffset.y - i * deckSpacing);
				}
			}
		}
	}
}

export function renderSolitaireState(ctx: CanvasRenderingContext2D, solitaire: SolitaireState) {
	// deck or temp slot
	{
		if (solitaire.deck.length > 0) {
			for (var i = 0; i < deckCardsToRender(solitaire); i++) {
				renderHiddenCard(ctx, null, deckOffset.x, deckOffset.y - i * deckSpacing);
			}
		} else {
			if (solitaire.temp == undefined) {
				renderEmptySlot(ctx, deckOffset.x, deckOffset.y);
			} else {
				renderCard(ctx, solitaire.temp, deckOffset.x, deckOffset.y);
			}
		}
	}

	// play stacks
	{

		for (var playColumn in solitaire.play) {
			const playColumnId = parseInt(playColumn);
			const playStack = solitaire.play[playColumn];

			if (playStack.length == 0) {
				renderEmptySlot(ctx, playStacksOffset.x + playStackSpacing.x * playColumnId, playStacksOffset.y);
			}

			const firstMoveableIndex = solitaire.getFirstMoveableCardIndex(playColumnId);

			for (var cardKey in playStack) {
				const cardIndex = parseInt(cardKey);
				const x = playStacksOffset.x + playStackSpacing.x * playColumnId;
				const y = playStacksOffset.y + playStackSpacing.y * cardIndex;

				let params: RenderCardParams = undefined;
				if (cardIndex == firstMoveableIndex) {
					params = {
						fillStyle: 'rgb(255, 255, 0)',
					}
				} else if (cardIndex > firstMoveableIndex) {
					params = {
						fillStyle: 'rgb(0, 255, 255)',
					}
				}

				renderCard(ctx, playStack[cardIndex], x, y, params);
			}
		}
	}

	// drawn pool
	{

		for (var drawnIndex in solitaire.pool) {
			for (var cardKey in solitaire.pool) {
				const card = solitaire.pool[cardKey];
				const x = poolCardsOffset.x + poolCardsSpacing * parseInt(cardKey);
				const y = poolCardsOffset.y;
				renderCard(ctx, card, x, y, { orientation: 'vertical' });
			}
		}
	}

	// target stacks
	{
		var targetIndex = 0;
		solitaire.target.forEach((stack, key) => {
			const suite = key as CardSuite;
			if (stack.length == 0) {
				renderEmptySlot(ctx, targetStacksOffset.x, targetStacksOffset.y + targetIndex * targetStacksSpacing);

			}
			targetIndex++;
		});
	}
}
