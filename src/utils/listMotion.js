export function mergeItemsWithExiting(currentItems, exitingItems, previousItems) {
  const current = currentItems || [];
  const exiting = exitingItems || [];

  if (!exiting.length) return current;

  const currentById = new Map(current.map((item) => [item.id, item]));
  const exitingById = new Map(exiting.map((item) => [item.id, item]));
  const merged = [];
  const used = new Set();
  const order = previousItems?.length ? previousItems : [...current, ...exiting];

  order.forEach((item) => {
    if (currentById.has(item.id)) {
      merged.push(currentById.get(item.id));
      used.add(item.id);
      return;
    }

    if (exitingById.has(item.id)) {
      merged.push(exitingById.get(item.id));
      used.add(item.id);
    }
  });

  current.forEach((item) => {
    if (!used.has(item.id)) {
      merged.push(item);
    }
  });

  exiting.forEach((item) => {
    if (!used.has(item.id)) {
      merged.push(item);
    }
  });

  return merged;
}
