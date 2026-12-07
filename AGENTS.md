# Poker games

Use the shared illustrated deck in `games/poker-deck.js` for every new poker game. Load it after the document body exists and call `PocketPokerDeck.install()` once. Use `PocketPokerDeck.face(cardId, highlight)` for all visible cards and the identical `PocketPokerDeck.back` markup for hidden cards.

The 52 IDs run from 0 to 51, in spades, hearts, diamonds, clubs order. Each suit runs from two through ace. Adapt games with a different card encoding at the rendering boundary. Games with jokers also load `games/poker-jokers.js` and use `PocketPokerDeck.joker(isBig, language)` for the two illustrated faces.

Use `PocketPokerDeck.suitMark(suitIndex, language)` for suit indicators in menus, controls, and table labels. The deck supplies red ink for hearts and diamonds and charcoal ink for spades and clubs. Give the mark an ivory background on dark felt. In hand histories, save plain-text card names with `PocketPokerDeck.shortName(cardId)` and render each entry with `PocketPokerDeck.formatCardText(text)`.

Register new poker games in the Card Game Room. Use the same card dimensions for opponents and players, keep the corner ranks legible in grayscale, and include the shared deck in offline builds. The Hold’em table is the reference for sizing and winning-card outlines.
