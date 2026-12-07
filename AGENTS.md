# Poker games

Use the shared illustrated deck in `games/poker-deck.js` for every new poker game. Load it after the document body exists and call `PocketPokerDeck.install()` once. Use `PocketPokerDeck.face(cardId, highlight)` for all visible cards and the identical `PocketPokerDeck.back` markup for hidden cards.

The 52 IDs run from 0 to 51, in spades, hearts, diamonds, clubs order. Each suit runs from two through ace. Adapt games with a different card encoding at the rendering boundary. Games with jokers also load `games/poker-jokers.js` and use `PocketPokerDeck.joker(isBig, language)` for the two illustrated faces.

Register new poker games in the Card Game Room. Use the same card dimensions for opponents and players, keep the corner ranks legible in grayscale, and include the shared deck in offline builds. The Hold’em table is the reference for sizing and winning-card outlines.
