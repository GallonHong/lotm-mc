// Min-heap for real-time crate resets. Values are references to the exact
// cooldown record, so a stale retry can never reopen a newly looted crate.
export class Deadlines {
 entries = [];
 first() { return this.entries[0]?.at ?? Infinity; }
 add(at, state) {
  const heap = this.entries;
  let index = heap.length;
  const value = { at, state };
  while (index > 0) {
   const parent = (index - 1) >>> 1;
   if (heap[parent].at <= at) break;
   heap[index] = heap[parent];
   index = parent;
  }
  heap[index] = value;
 }
 pop() {
  const heap = this.entries, head = heap[0], tail = heap.pop();
  if (!heap.length) return head?.state;
  let index = 0;
  while (index * 2 + 1 < heap.length) {
   let child = index * 2 + 1;
   if (child + 1 < heap.length && heap[child + 1].at < heap[child].at) child++;
   if (heap[child].at >= tail.at) break;
   heap[index] = heap[child];
   index = child;
  }
  heap[index] = tail;
  return head.state;
 }
}
