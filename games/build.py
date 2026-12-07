"""Build one self-contained offline page from the standalone game sources."""
import json
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parent

def embedded_game(folder):
    source = (folder / "index.html").read_text()
    deck_tag = '<script src="../games/poker-deck.js"></script>'
    if deck_tag in source:
        source = source.replace(deck_tag, "<script>" + (here / "poker-deck.js").read_text() + "</script>")
    for prefix in ["games/", "../games/"]:
        source = source.replace(f'<script src="{prefix}players.js"></script>', "<script>" + (here / "players.js").read_text() + "</script>")
    for name in ["engine.js", "pieces.js", "app.js"]:
        tag = f'<script src="{name}"></script>'
        if tag in source:
            source = source.replace(tag, "<script>" + (folder / name).read_text() + "</script>")
    return source.replace("<main>", "<script>window.inGamesHub=true;</script><main>", 1)

games = {"go": embedded_game(root), "chess": embedded_game(root / "chess"), "connect4": embedded_game(root / "connect4"), "xiangqi": embedded_game(root / "xiangqi"), "checkers": embedded_game(root / "checkers"), "blackjack": embedded_game(root / "blackjack"), "holdem": embedded_game(root / "holdem"), "tractor": embedded_game(root / "tractor"), "chicago": embedded_game(root / "chicago")}
encoded = json.dumps(games, ensure_ascii=True).replace("<", "\\u003c")
template = (here / "menu.template.txt").read_text()
template = template.replace("/* PLAYER_PROFILES */", (here / "players.js").read_text()).replace("/* LEADERBOARD */", (here / "leaderboard.js").read_text())
(here / "index.html").write_text(template.replace("/* EMBEDDED_BOARDS */", encoded))
