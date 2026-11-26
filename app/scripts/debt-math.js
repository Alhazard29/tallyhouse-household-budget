// How long the debts take to clear, month by month, under a chosen order of attack.

const MAX_MONTHS = 600;

/** Highest rate first (avalanche) or smallest balance first (snowball). */
export function attackOrder(debts, order) {
  const list = debts.filter((debt) => debt.balance > 0);
  return order === 'snowball'
    ? list.sort((a, b) => a.balance - b.balance)
    : list.sort((a, b) => b.rate - a.rate || a.balance - b.balance);
}

/**
 * Pay every minimum, then send `extra` (plus the minimums of debts already cleared) to the first debt in the order.
 * Returns the months it takes, the interest paid, the total owed after each month and when each debt clears.
 * `stuck` is true when the payments never beat the interest.
 */
export function payoffPlan(debts, extra, order) {
  const queue = attackOrder(debts, order).map((debt) => ({ ...debt }));
  const budget = queue.reduce((total, debt) => total + debt.minimum, 0) + extra;
  const owed = () => queue.reduce((total, debt) => total + debt.balance, 0);
  const balances = [owed()];
  const cleared = [];
  let interest = 0;
  let months = 0;

  while (owed() > 0 && months < MAX_MONTHS) {
    months += 1;
    let pot = budget;
    for (const debt of queue) {
      if (debt.balance <= 0) continue;
      const charge = Math.round((debt.balance * debt.rate) / 1200);
      debt.balance += charge;
      interest += charge;
      const pay = Math.min(debt.minimum, debt.balance, pot);
      debt.balance -= pay;
      pot -= pay;
    }
    for (const debt of queue) {
      if (pot <= 0) break;
      if (debt.balance <= 0) continue;
      const pay = Math.min(pot, debt.balance);
      debt.balance -= pay;
      pot -= pay;
    }
    for (const debt of queue) {
      if (debt.balance <= 0 && !cleared.some((done) => done.id === debt.id)) cleared.push({ id: debt.id, name: debt.name, month: months });
    }
    balances.push(owed());
  }
  return { months, interest, balances, cleared, stuck: owed() > 0, budget };
}
