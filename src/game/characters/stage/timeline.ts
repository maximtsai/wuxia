/** In-place scheduled queue that avoids allocating empty arrays on idle frames. */
export class TimedQueue<T extends { at: number }> {
  private items: T[] = [];

  get length() {
    return this.items.length;
  }

  push(item: T) {
    this.items.push(item);
  }

  clear() {
    this.items.length = 0;
  }

  /** Invokes `onDue` for every item with `item.at <= now` and removes them in place. */
  flush(now: number, onDue: (item: T) => void) {
    if (!this.items.length) return;
    const due: T[] = [];
    let write = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.at <= now) due.push(item);
      else this.items[write++] = item;
    }
    this.items.length = write;
    for (const item of due) onDue(item);
  }

  /** Removes every item with `item.at <= now` without running a callback. */
  expire(now: number) {
    if (!this.items.length) return;
    let write = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.at > now) this.items[write++] = item;
    }
    this.items.length = write;
  }

  /** Sums a numeric field over matching entries without intermediate arrays. */
  sumWhere(predicate: (item: T) => boolean, value: (item: T) => number) {
    let total = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (predicate(item)) total += value(item);
    }
    return total;
  }
}
