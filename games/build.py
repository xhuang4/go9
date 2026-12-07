"""Build one self-contained offline page from the standalone game sources."""
import json
import re
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parent

def embedded_game(folder):
    source = (folder / "index.html").read_text()
    puzzle_style = '<link rel="stylesheet" href="../games/puzzle.css">'
    if puzzle_style in source:
        source = source.replace(puzzle_style, "<style>" + (here / "puzzle.css").read_text() + "</style>")
    for name in ["poker-deck.js", "poker-jokers.js"]:
        tag = re.compile(r'<script src="\.\./games/' + re.escape(name) + r'(?:\?[^"]*)?"></script>')
        # The hub already includes both renderers for its own logos. Each frame
        # gets those same scripts in their original order when the game opens.
        source = tag.sub(f"<!-- shared:{Path(name).stem} -->", source)
    for prefix in ["games/", "../games/"]:
        source = source.replace(f'<script src="{prefix}players.js"></script>', "<script>" + (here / "players.js").read_text() + "</script>")
    for name in ["engine.js", "pieces.js", "app.js"]:
        tag = re.compile(r'<script src="' + re.escape(name) + r'(?:\?[^"]*)?"></script>')
        if tag.search(source):
            source = tag.sub(lambda _: "<script>" + (folder / name).read_text() + "</script>", source)
    return source.replace("<main>", "<script>window.inGamesHub=true;</script><main>", 1)

games = {"go": embedded_game(root), "chess": embedded_game(root / "chess"), "connect4": embedded_game(root / "connect4"), "xiangqi": embedded_game(root / "xiangqi"), "checkers": embedded_game(root / "checkers"), "blackjack": embedded_game(root / "blackjack"), "holdem": embedded_game(root / "holdem"), "tractor": embedded_game(root / "tractor"), "solitaire": embedded_game(root / "solitaire"), "chicago": embedded_game(root / "chicago"), "sudoku": embedded_game(root / "sudoku"), "minesweeper": embedded_game(root / "minesweeper")}
encoded = json.dumps(games, ensure_ascii=True).replace("<", "\\u003c")
template = (here / "menu.template.txt").read_text()
template = template.replace("<!-- MENU_LOGOS -->", (here / "menu-logos.svg").read_text())
template = template.replace("/* SHARED_DECK */", (here / "poker-deck.js").read_text()).replace("/* SHARED_JOKERS */", (here / "poker-jokers.js").read_text())
template = template.replace("/* PLAYER_PROFILES */", (here / "players.js").read_text()).replace("/* LEADERBOARD */", (here / "leaderboard.js").read_text())
(here / "index.html").write_text(template.replace("/* EMBEDDED_BOARDS */", encoded))
