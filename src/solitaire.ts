import seedrandom from "seedrandom";

const NumColumns = 7;
const NumCardsPerDraw = 3;

const Suites = ['hearts', 'clubs', 'diamonds', 'spades']
const Values = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king']

export type CardSuite = typeof Suites[number];
export type CardValue = typeof Values[number];
export type CardColor = 'red' | 'black';

export interface Card {
	value: CardValue;
	suite: CardSuite;
}

type CardStack = Card[];

function resetDeck(deck: CardStack) {
	deck.length = 0;

	for (var suite of Suites) {
		for (var value of Values) {
			deck.push({
				suite: suite,
				value: value
			});
		}
	}
}

function shuffleDeck(deck: CardStack, rng: seedrandom.PRNG) {
	for (var i = deck.length - 1; i >= 1; i--) {
		var j = Math.floor(rng() * (i + 1))
		var temp = deck[j];
		deck[j] = deck[i];
		deck[i] = temp;
	}

	return deck;
}

function cardSuiteColor(suite: CardSuite) {
	switch (suite) {
		default: return undefined;
		case 'hearts':
		case 'diamonds': return 'red';
		case 'spades':
		case 'clubs': return 'black';
	}
}

function cardValueOrder(value: CardValue) {
	switch (value) {
		default: return undefined;
		case 'ace': return 0;
		case '2': return 1;
		case '3': return 2;
		case '4': return 3;
		case '5': return 4;
		case '6': return 5;
		case '7': return 6;
		case '8': return 7;
		case '9': return 8;
		case '10': return 9;
		case 'jack': return 10;
		case 'queen': return 11;
		case 'king': return 12;
	}
}

function oppositeColor(cardColor: CardColor) {
	switch (cardColor) {
		default: return undefined;
		case 'red': return 'black';
		case 'black': return 'red';
	}
}

export function canCardAttach(child: Card, parent: Card): boolean {
	const childOrder = cardValueOrder(child.value);
	const parentOrder = cardValueOrder(parent.value);
	const childColor = cardSuiteColor(child.suite);
	const parentColor = cardSuiteColor(parent.suite);
	const oppositeParentColor = oppositeColor(parentColor);

	const orderCorrect = childOrder == parentOrder - 1;
	const colorCorrect = childColor == oppositeParentColor;

	return orderCorrect && colorCorrect;
}

export interface SolitairePosition {
	region: 'play' | 'target' | 'pool' | 'temp' | 'deck',
	index?: number,
	playColumn?: number,
	targetSuite?: CardSuite,
}

export type SolitaireCommandType = 'deal' | 'draw' | 'move';

export interface SolitaireMoveSource {
	region: 'play' | 'pool' | 'temp';
	index?: number;
	playColumn?: number;
}

export interface SolitaireMoveTarget {
	region: 'play' | 'temp' | 'target';
	index?: number;
	playColumn?: number;
	targetSuite?: CardSuite;
}

export interface SolitaireCommand {
	type: SolitaireCommandType;
	move?: {
		source: SolitaireMoveSource;
		target: SolitaireMoveTarget;
	}
}

type StackSet = CardStack | Array<CardStack> | Map<CardSuite, CardStack> | Card | undefined;

export class SolitaireState {
	stackSets: Record<string, StackSet>;

	constructor() {
		this.stackSets = {
			deck: [],
			pool: [],
			play: [],
			target: new Map<CardSuite, CardStack>(),
			temp: undefined,
		};

		for (let i = 0; i < 7; i++) {
			this.play.push([]);
		}

		for (const suite of Suites) {
			this.target.set(suite, []);
		}

		this.reset();
	}

	get deck(): CardStack {
		return this.stackSets.deck as CardStack;
	}

	get play(): Array<CardStack> {
		return this.stackSets.play as Array<CardStack>;
	}

	get target(): Map<CardSuite, CardStack> {
		return this.stackSets.target as Map<CardSuite, CardStack>;
	}

	get pool(): CardStack {
		return this.stackSets.pool as CardStack;
	}

	get temp(): Card | undefined {
		return this.stackSets.temp as Card;
	}

	set temp(value: Card | undefined) { this.stackSets.temp = value; }

	reset() {

		this.stackSets = {
			deck: [],
			pool: [],
			play: [],
			target: new Map<CardSuite, CardStack>(),
			temp: undefined,
		};

		for (let i = 0; i < 7; i++) {
			this.play.push([]);
		}

		for (const suite of Suites) {
			this.target.set(suite, []);
		}
	}

	copy(): SolitaireState {
		let newState = new SolitaireState();

		for (const card of this.deck) {
			newState.deck.push(card);
		}

		for (const card of this.pool) {
			newState.pool.push(card);
		}

		for (const stackId in this.play) {
			for (const card of this.play[stackId]) {
				newState.play[stackId].push(card);
			}
		}

		for (const suite in this.target) {
			for (const card of this.target[suite]) {
				newState.target[suite].push(card);
			}
		}

		newState.temp = this.temp;

		return newState;
	}

	getFirstMoveableCardIndex(column: number) {
		console.assert(column >= 0 && column < this.play.length);
		const stack = this.play[column];
		if (stack.length == 0) {
			return undefined;
		}

		var index = stack.length - 1;
		var card = stack[index];

		for (var i = stack.length - 2; i >= 0; i--) {
			if (!canCardAttach(card, stack[i])) {
				break;
			}
			index = i;
		}

		return index;
	}

	getCardAtPosition(position: SolitairePosition): Card | undefined {
		switch (position.region) {
			case 'pool': {
				if (this.pool.length == 0) {
					return undefined;
				}
				const index = position.index ?? this.pool.length - 1;
				return this.pool[index];
			}
			case 'target': {
				console.assert(position.targetSuite != undefined);
				const stack = this.target[position.targetSuite];
				if (stack.length == 0) {
					return undefined;
				}
				const index = position.index ?? stack.length - 1;
				return stack.at(index);
			}
			case 'play': {
				console.assert(position.playColumn != undefined);
				const stack = this.play[position.playColumn];
				const index = position.index ?? stack.length - 1;
				console.assert(index < 0 || index >= stack.length);
				return stack.at(index);
			}
			case 'temp': {
				return this.temp;
			}
			case 'deck': {
				let index = position.index ?? this.deck.length - 1;
				return this.deck.at(index);
			}
		}
	}
}

// validates the move source in isolation
function isValidMoveSource(state: SolitaireState, moveSource: SolitaireMoveSource) {
	switch (moveSource.region) {
		default: return false;
		case 'temp': return state.temp != undefined;
		case 'pool': return state.pool.length > 0;
		case 'play': {
			if (moveSource.playColumn == undefined || moveSource.playColumn < 0 || moveSource.playColumn >= 7) {
				return false;
			}
			const firstMoveableIndex = state.getFirstMoveableCardIndex(moveSource.playColumn);
			let index = moveSource.index ?? state.play[moveSource.playColumn].length - 1;
			return index >= firstMoveableIndex;
		}
	}
}

// validates the move target in isolation
function isValidMoveTarget(state: SolitaireState, moveTarget: SolitaireMoveTarget) {
	switch (moveTarget.region) {
		default: return false;
		case 'temp': return state.temp == undefined;
		case 'target': return moveTarget.targetSuite != undefined;
		case 'play':
	}
}

function isValidMove(state: SolitaireState, moveSource: SolitaireMoveSource, moveTarget: SolitaireMoveTarget) {

}

function canApplySolitaireCommand(state: SolitaireState, command: SolitaireCommand) {
	switch (command.type) {
		default: return false;
		case 'deal': return state.deck.length == 52;
		case 'draw': return state.deck.length > 0 && state.deck.length < 52;
		case 'move': {

		}
	}
}

function tryApplyDealCommand(state: SolitaireState): { success: boolean, state: SolitaireState | undefined } {
	if (state.deck.length == 0) {
		return { success: false, state: undefined };
	}
}

function tryApplySolitaireCommand(state: SolitaireState, command: SolitaireCommand): { success: boolean, state: SolitaireState } {

	switch (command.type) {
		case 'deal': return
	}

	const success: boolean = true;
	return { success: true, state: state };
}

export class Solitaire {
	state: SolitaireState;

	constructor(seed?: string) {
		this.state = new SolitaireState();

		seed = seed ?? `${performance.now().toString().replace(".", "")}${performance.now().toString().replace(".", "")}`;
		console.log(seed);
		shuffleDeck(this.state.deck, seedrandom.xor128(seed));
	}

	get deck() { return this.state.deck; }
	get pool() { return this.state.pool; }
	get play() { return this.state.play; }
	get target() { return this.state.target; }
	get temp() { return this.state.temp; }

	tryApplyCommand(command: SolitaireCommand): boolean {
		let changes = [];

		switch (command.type) {
			case 'deal': {
				// can only apply deal command
				if (this.state.deck.length == 52) {
					for (var row = 0; row < 7; row++) {
						for (var column = row; column < 7; column++) {
							const card = this.state.deck.pop();
							changes.push({
								card: card,
								position: {
									region: 'play',
									play: {
										column: column
									}
								}
							});
							this.state.play[column].push(card);
						}
					}
				}
			}
		}

		return false;
	}

	drawCards() {
		for (var i = 0; i < 3; i++) {
			var nextCard = this.state.deck.pop();
			if (nextCard) {
				this.state.pool.push(nextCard);
			}
		}

		return this.state.pool.length > 0;
	}
}

