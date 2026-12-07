const Klondike = (() => {
  const suit = card => Math.floor(card / 13);
  const rank = card => (card % 13 + 1) % 13 + 1;
  const red = card => suit(card) === 1 || suit(card) === 2;
  function deal() {
    const stock = Array.from({length:52}, (_, i) => i);
    for (let i = stock.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [stock[i], stock[j]] = [stock[j], stock[i]];
    }
    const columns = Array.from({length:7}, () => []);
    for (let row = 0; row < 7; row++) {
      for (let col = row; col < 7; col++) columns[col].push(stock.pop());
    }
    return {stock, waste:[], homes:[[],[],[],[]], columns, hidden:[0,1,2,3,4,5,6], moves:0};
  }
  function draw(state) {
    if (state.stock.length) state.waste.push(state.stock.pop());
    else if (state.waste.length) state.stock = state.waste.splice(0).reverse();
    else return false;
    state.moves++;
    return true;
  }
  function pile(state, loc) {
    if (loc.kind === 'waste') return state.waste;
    if (loc.kind === 'home') return state.homes[loc.col];
    return state.columns[loc.col];
  }
  function descends(upper, lower) {
    return rank(upper) === rank(lower) + 1 && red(upper) !== red(lower);
  }
  function move(state, from, to) {
    if (to.kind !== 'home' && to.kind !== 'column') return false;
    const source = pile(state, from), target = pile(state, to);
    const start = from.kind === 'column' ? from.at : source.length - 1;
    if (target === source || start < 0 || start >= source.length) return false;
    if (from.kind === 'column' && start < state.hidden[from.col]) return false;
    const cards = source.slice(start), first = cards[0];
    if (cards.some((card,i) => i > 0 && !descends(cards[i-1],card))) return false;
    if (to.kind === 'home') {
      if (cards.length !== 1 || suit(first) !== to.col || rank(first) !== target.length + 1) return false;
    } else if (target.length ? !descends(target[target.length-1],first) : rank(first) !== 13) return false;
    target.push(...source.splice(start));
    if (from.kind === 'column' && source.length && source.length === state.hidden[from.col]) state.hidden[from.col]--;
    state.moves++;
    return true;
  }
  return {deal,draw,move};
})();
