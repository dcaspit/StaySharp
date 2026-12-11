import { CATEGORIES, LANGUAGES, type BankQuestion } from './types.ts'

function lines(...rows: string[]): string {
  return rows.join('\n')
}

function assertBank(questions: readonly BankQuestion[]): void {
  if (questions.length < 16 || questions.length > 20) {
    throw new Error(`Question bank must contain 16–20 questions, found ${questions.length}.`)
  }
  const ids = new Set<string>()
  for (const question of questions) {
    if (ids.has(question.id)) throw new Error(`Duplicate question id ${question.id}.`)
    ids.add(question.id)
    if (question.options.length !== 4) throw new Error(`${question.id} needs 4 options.`)
    if (new Set(question.options).size !== 4) {
      throw new Error(`${question.id} has duplicate options.`)
    }
    if (question.prompt.trim() === '' || question.explanation.trim() === '') {
      throw new Error(`${question.id} needs a prompt and an explanation.`)
    }
    const rowCount = question.code.split('\n').length
    const seen = new Set<number>()
    let previous = 0
    if (question.highlightLines.length === 0) {
      throw new Error(`${question.id} needs at least one highlight line.`)
    }
    for (const line of question.highlightLines) {
      if (!Number.isInteger(line) || line < 1 || line > rowCount) {
        throw new Error(`${question.id} highlight line ${line} is outside 1–${rowCount}.`)
      }
      if (seen.has(line) || line <= previous) {
        throw new Error(`${question.id} highlight lines must be unique and ascending.`)
      }
      seen.add(line)
      previous = line
    }
  }
  for (const language of LANGUAGES) {
    if (!questions.some((question) => question.language === language)) {
      throw new Error(`Bank is missing ${language}.`)
    }
  }
  for (const category of CATEGORIES) {
    if (!questions.some((question) => question.category === category)) {
      throw new Error(`Bank is missing ${category}.`)
    }
  }
}

export const BANK: readonly BankQuestion[] = [
  {
    id: 'q_ts_microtasks',
    language: 'typescript',
    category: 'output',
    difficulty: 'hard',
    prompt:
      'Once the call stack is clear and the microtasks queued by this snippet have run, what is `logs`?',
    code: lines(
      'const logs: string[] = [];',
      '',
      'async function run() {',
      '  logs.push("A");',
      '  await Promise.resolve();',
      '  logs.push("B");',
      '}',
      '',
      'logs.push("C");',
      'void run();',
      'Promise.resolve().then(() => logs.push("D"));',
      'logs.push("E");',
    ),
    options: [
      '["C", "A", "E", "B", "D"]',
      '["C", "A", "B", "D", "E"]',
      '["A", "C", "E", "B", "D"]',
      '["C", "E", "A", "D", "B"]',
    ],
    correctOptionIndex: 0,
    explanation:
      'C and A run synchronously, and run() suspends at the await. Awaiting an already resolved promise still queues the rest of run as a microtask; it does not continue inline. D is queued after that, then E runs before the stack clears. Microtasks then run in queue order, so B is logged before D.',
    highlightLines: [5, 10, 11],
  },
  {
    id: 'q_ts_foreach_async',
    language: 'typescript',
    category: 'bug',
    difficulty: 'hard',
    prompt:
      'Callers always observe an empty array from `loadActive`, even when some users are active. What is the bug?',
    code: lines(
      'interface User {',
      '  id: string;',
      '  active: boolean;',
      '}',
      '',
      'async function loadActive(',
      '  ids: string[],',
      '  fetchUser: (id: string) => Promise<User>,',
      ') {',
      '  const results: string[] = [];',
      '  ids.forEach(async (id) => {',
      '    const user = await fetchUser(id);',
      '    if (user.active) results.push(id);',
      '  });',
      '  return results;',
      '}',
    ),
    options: [
      '`forEach` ignores the promises its callback returns, so the function returns before any `push` runs.',
      '`forEach` throws if the callback is async, so `results` is never filled.',
      '`results` is const, so `push` is a type error and this cannot run.',
      '`fetchUser` is invoked with the whole `ids` array, so every lookup rejects.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`forEach` calls the async function and discards the promise it returns. The awaits inside those callbacks do not pause `loadActive`, so `return results` runs on the same turn, while `results` is still empty. The later pushes also mutate the array the caller already received. `for...of` with `await`, or `Promise.all`, is the fix.',
    highlightLines: [11, 15],
  },
  {
    id: 'q_ts_unique_includes',
    language: 'typescript',
    category: 'systems',
    difficulty: 'medium',
    prompt:
      'This runs on batches of about 100,000 ids, most of them unique. What dominates the cost?',
    code: lines(
      'function uniqueSorted(nums: number[]): number[] {',
      '  const out: number[] = [];',
      '  for (const n of nums) {',
      '    if (!out.includes(n)) out.push(n);',
      '  }',
      '  return out.sort((a, b) => a - b);',
      '}',
    ),
    options: [
      '`includes` scans the growing prefix, so the loop is quadratic in the number of unique values.',
      '`sort` is unstable, so the function reorders equal ids and that comparison dominates.',
      'The comparator `a - b` overflows for these ids and forces extra passes.',
      '`push` reallocates on every insert, which makes the whole function exponential.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Each `includes` walks `out` from the start. With about n distinct ids that is about n²/2 comparisons, which swamps the final n log n sort. A `Set` records seen ids in expected linear time; the array is then sorted once. `push` is amortized constant time, not exponential.',
    highlightLines: [4],
  },
  {
    id: 'q_ts_checkout_gateway',
    language: 'typescript',
    category: 'architecture',
    difficulty: 'medium',
    prompt:
      'A new card provider ships every quarter. Which change best keeps `charge` closed to modification?',
    code: lines(
      'class CheckoutService {',
      '  charge(order: Order): Promise<Receipt> {',
      '    if (order.provider === "stripe") {',
      '      return this.stripe.capture(order.amount, order.currency);',
      '    }',
      '    if (order.provider === "adyen") {',
      '      return this.adyen.pay(order);',
      '    }',
      '    throw new Error(`unsupported provider ${order.provider}`);',
      '  }',
      '}',
    ),
    options: [
      'Depend on a `PaymentGateway` port and register one adapter per provider outside `CheckoutService`.',
      'Add another `if` branch for each provider and cover it with one more unit test.',
      'Type `order.provider` as `any` so each SDK can be called by a shared method name.',
      'Move the Stripe and Adyen SDK calls onto the `Order` class itself.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Every new provider currently edits `charge`, and the service is coupled to two SDKs. A small port (`charge(order): Promise<Receipt>`) lets each adapter live with its SDK. `CheckoutService` takes the port (or a registry of ports) and stops growing. Another branch keeps the modification open; `any` and methods on `Order` push the same knowledge somewhere less testable.',
    highlightLines: [3, 6],
  },
  {
    id: 'q_py_mutable_default',
    language: 'python',
    category: 'bug',
    difficulty: 'medium',
    prompt: 'What is `second`, and how does it relate to `first`?',
    code: lines(
      'def add_tag(item, tags=[]):',
      '    tags.append(item)',
      '    return tags',
      '',
      'first = add_tag("auth")',
      'second = add_tag("cache")',
    ),
    options: [
      '`["auth", "cache"]`. `first` is that same list object.',
      '`["cache"]`. Each call gets a fresh default list.',
      '`["auth"]`. The second call returns the first result unchanged.',
      'A `TypeError`. A list is not allowed as a default value.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Default values are created once, when the function is defined, not on each call. Both calls share that one list, so the second append sees `"auth"` already there, and `first` and `second` are the same object. Use `tags=None` and create a new list inside the function when it is `None`.',
    highlightLines: [1],
  },
  {
    id: 'q_py_loop_closure',
    language: 'python',
    category: 'output',
    difficulty: 'medium',
    prompt: 'What does this print?',
    code: lines(
      'funcs = []',
      'for i in range(3):',
      '    funcs.append(lambda: i)',
      '',
      'print([f() for f in funcs])',
    ),
    options: ['[2, 2, 2]', '[0, 1, 2]', '[3, 3, 3]', '[0, 0, 0]'],
    correctOptionIndex: 0,
    explanation:
      'The lambdas close over the name `i`, not over the integer it held when they were created. The loop leaves `i` equal to 2, and every call reads that current value. `range(3)` never assigns 3. Binding the value with `lambda i=i: i` gives `[0, 1, 2]`.',
    highlightLines: [2, 3],
  },
  {
    id: 'q_py_gather_order',
    language: 'python',
    category: 'systems',
    difficulty: 'hard',
    prompt: 'What does `main` print, and why is that order stable?',
    code: lines(
      'import asyncio',
      '',
      'async def main():',
      '    logs = []',
      '',
      '    async def worker(name):',
      '        logs.append(name)',
      '        await asyncio.sleep(0)',
      '        logs.append(name.upper())',
      '',
      '    await asyncio.gather(worker("a"), worker("b"))',
      '    print(logs)',
      '',
      'asyncio.run(main())',
    ),
    options: [
      '["a", "b", "A", "B"]. One thread runs `a` until it awaits, then `b` until it awaits, then each continuation.',
      '["a", "A", "b", "B"]. `gather` finishes each worker before starting the next.',
      '["A", "B", "a", "b"]. The uppercase appends are scheduled before the workers run.',
      'The order is undefined. `gather` runs the two workers on different threads.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`asyncio` runs this on one thread. `gather` starts `worker("a")` first; it logs `"a"` and suspends at `sleep(0)`, which yields without a real delay. `worker("b")` then logs `"b"` and suspends. The event loop resumes them in scheduler order, so the uppercase logs follow. Nothing here is parallel, so the interleaving is determined by the await points.',
    highlightLines: [8, 11],
  },
  {
    id: 'q_py_bare_except',
    language: 'python',
    category: 'architecture',
    difficulty: 'medium',
    prompt: 'What is the design problem with this handler?',
    code: lines(
      'def handle(request):',
      '    try:',
      '        user = auth(request)',
      '        return billing.charge(user, request.amount)',
      '    except Exception:',
      '        return {"ok": False}',
    ),
    options: [
      'Auth failures, billing failures, and bugs all become the same result, so callers cannot retry or alert differently.',
      '`auth` is illegal inside `try`, so this file does not import.',
      'Returning a dict violates the style guide and callers are required to reject it.',
      '`charge` has to be a generator, otherwise the `return` drops the amount.',
    ],
    correctOptionIndex: 0,
    explanation:
      'A bare `Exception` handler is a boundary that hides the failure mode. A bug in `charge` looks like a declined payment, and a timeout looks like a bad token. Catch the specific errors you can handle at this edge, and let unexpected exceptions surface. If the API must return a body, map each failure to a distinct, typed result.',
    highlightLines: [5, 6],
  },
  {
    id: 'q_swift_retain_cycle',
    language: 'swift',
    category: 'bug',
    difficulty: 'hard',
    prompt:
      '`start()` has run, and the owner then drops its only reference to the `Room`. What goes wrong?',
    code: lines(
      'class Room {',
      '    let name: String',
      '    var onUpdate: (() -> Void)?',
      '    init(name: String) { self.name = name }',
      '    func start() {',
      '        onUpdate = {',
      '            print(self.name)',
      '        }',
      '    }',
      '}',
    ),
    options: [
      'The closure retains `self`, and `Room` retains the closure, so the instance stays in memory.',
      'An optional closure is never retained, so `onUpdate` becomes nil immediately.',
      '`name` is a value, so reading it inside a closure does not compile.',
      '`start()` is not `mutating`, so the assignment is ignored at runtime.',
    ],
    correctOptionIndex: 0,
    explanation:
      'A class instance is a reference type, and a closure captures it strongly unless you write a capture list. `Room` stores that closure in `onUpdate`, so the instance and the closure keep each other alive after the owner lets go. `[weak self]` breaks the cycle; the closure should then handle a nil `self`.',
    highlightLines: [3, 6, 7],
  },
  {
    id: 'q_swift_array_cow',
    language: 'swift',
    category: 'output',
    difficulty: 'medium',
    prompt: 'What does this print?',
    code: lines(
      'var a = [1, 2, 3]',
      'var b = a',
      'b.append(4)',
      'print(a.count, b.count)',
    ),
    options: ['3 4', '4 4', '3 3', '4 3'],
    correctOptionIndex: 0,
    explanation:
      '`Array` is a value type with copy-on-write. `b = a` shares the buffer only until a mutation. `append` copies that buffer for `b` and then adds 4, so `a` still has three elements and `b` has four. Assignment did not make `b` an alias of `a`.',
    highlightLines: [2, 3],
  },
  {
    id: 'q_swift_actor_counter',
    language: 'swift',
    category: 'systems',
    difficulty: 'hard',
    prompt: 'What does `demo()` print?',
    code: lines(
      'actor Counter {',
      '    private var value = 0',
      '    func increment() { value += 1 }',
      '    func current() -> Int { value }',
      '}',
      '',
      'func demo() async {',
      '    let counter = Counter()',
      '    async let first: Void = counter.increment()',
      '    async let second: Void = counter.increment()',
      '    _ = await (first, second)',
      '    print(await counter.current())',
      '}',
    ),
    options: [
      '2. The actor runs the increments one at a time, and both finish before `current()`.',
      '1. The two calls race, and one write is lost.',
      '0. `async let` does not start the calls until the print.',
      'It does not compile. Actors forbid `async let`.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Actor-isolated methods do not run in parallel on the actor\'s state. The two `async let` calls are outstanding together, but `Counter` serializes them, so both increments land. The `await` on the pair waits until both have finished, and only then does `current()` read `2`.',
    highlightLines: [1, 9, 10],
  },
  {
    id: 'q_kt_checkout_ports',
    language: 'kotlin',
    category: 'architecture',
    difficulty: 'hard',
    prompt:
      'Tests need the gold-tier discount without opening a socket. Where should the discount rule live?',
    code: lines(
      'class OrderRepository(private val api: OrderApi) {',
      '    suspend fun checkout(cart: Cart): Receipt {',
      '        val user = api.currentUser()',
      '        if (user.tier == "gold") {',
      '            return api.pay(cart, discount = 0.15)',
      '        }',
      '        return api.pay(cart, discount = 0.0)',
      '    }',
      '}',
    ),
    options: [
      'In a checkout use case that depends on a user port and a payment port. The HTTP client is an adapter behind those ports.',
      'In `OrderApi`, as Retrofit default methods, so the discount is part of the HTTP interface.',
      'Behind a global `OrderApi` singleton whose base URL tests can replace.',
      'In a catch-all around `checkout` that returns a fake receipt when the network fails.',
    ],
    correctOptionIndex: 0,
    explanation:
      'The tier rule is domain behavior, but the only way to run it today is to call `OrderApi`. A use case that takes something like `UserDirectory` and `PaymentPort` can be tested with fakes, and `OrderRepository` becomes the adapter that implements those ports with Retrofit. A singleton base URL still performs HTTP-shaped calls, and swallowing network errors hides real failures.',
    highlightLines: [3, 5, 7],
  },
  {
    id: 'q_kt_lazy_sequence',
    language: 'kotlin',
    category: 'output',
    difficulty: 'medium',
    prompt: 'What does this print?',
    code: lines(
      'fun main() {',
      '    val items = mutableListOf("a", "b", "c")',
      '    val view = items.asSequence().map { it.uppercase() }',
      '    items.add("d")',
      '    println(view.toList())',
      '}',
    ),
    options: [
      '[A, B, C, D]',
      '[A, B, C]',
      '[a, b, c, d]',
      'It throws ConcurrentModificationException.',
    ],
    correctOptionIndex: 0,
    explanation:
      'A sequence is lazy. `map` does not walk `items` until a terminal operation. `add` happens before `toList()`, and the iterator is created then, so it sees four strings and uppercases each of them. Nothing mutates the list during iteration, so there is no concurrent modification.',
    highlightLines: [3, 4],
  },
  {
    id: 'q_kt_runblocking',
    language: 'kotlin',
    category: 'systems',
    difficulty: 'hard',
    prompt:
      'There is no mutex around `value`. With kotlinx.coroutines, what does this print?',
    code: lines(
      'import kotlinx.coroutines.*',
      '',
      'fun main() = runBlocking {',
      '    var value = 0',
      '    val job = launch {',
      '        repeat(1_000) { value++ }',
      '    }',
      '    repeat(1_000) { value++ }',
      '    job.join()',
      '    println(value)',
      '}',
    ),
    options: [
      '2000. This `runBlocking` scope is single-threaded, and neither loop suspends, so the increments never interleave.',
      'A number from 1000 to 2000. `value++` races between the parent and the child.',
      '1000. `join` cancels the child before it can increment.',
      'It deadlocks. `join` blocks the same thread that has to run the child.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`launch` here inherits the `runBlocking` event loop, which is confined to one thread. The parent loop has no suspension point, so it runs all 1,000 increments before `join`. `join` suspends rather than blocking that thread, and the child then runs its own uninterrupted loop. Both writes happen, in sequence, so the result is 2000. A `yield()` or `Dispatchers.Default` would change the story.',
    highlightLines: [5, 8, 9],
  },
  {
    id: 'q_go_slice_append',
    language: 'go',
    category: 'bug',
    difficulty: 'hard',
    prompt: 'What does this print?',
    code: lines(
      'package main',
      '',
      'import "fmt"',
      '',
      'func suffix(nums []int) []int {',
      '    head := nums[:2]',
      '    head = append(head, 99)',
      '    return head',
      '}',
      '',
      'func main() {',
      '    nums := []int{1, 2, 3, 4}',
      '    out := suffix(nums)',
      '    fmt.Println(nums, out)',
      '}',
    ),
    options: [
      '[1 2 99 4] [1 2 99]',
      '[1 2 3 4] [1 2 99]',
      '[1 2 99] [1 2 99]',
      'It panics. append grows past a slice that has no spare capacity.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`nums[:2]` has length 2 and the same capacity as `nums`, which is 4. `append` of one element fits in that capacity, so it writes into the shared array at index 2 and overwrites `3`. `out` is the three-element view of that array. Copy the slice (or use a full slice expression that caps capacity) before appending if the caller must keep `nums` intact.',
    highlightLines: [6, 7],
  },
  {
    id: 'q_go_nil_interface',
    language: 'go',
    category: 'output',
    difficulty: 'hard',
    prompt: 'What does this print?',
    code: lines(
      'package main',
      '',
      'import "fmt"',
      '',
      'type Err struct{ msg string }',
      '',
      'func (e *Err) Error() string {',
      '    if e == nil {',
      '        return ""',
      '    }',
      '    return e.msg',
      '}',
      '',
      'func fail() error {',
      '    var e *Err = nil',
      '    return e',
      '}',
      '',
      'func main() {',
      '    err := fail()',
      '    if err != nil {',
      '        fmt.Println("failed")',
      '    } else {',
      '        fmt.Println("ok")',
      '    }',
      '}',
    ),
    options: [
      'failed. The interface holds (*Err, nil), which is not a nil interface.',
      'ok. Returning a nil pointer produces a nil error.',
      'It does not compile. A nil *Err does not implement error.',
      'It panics when main compares err != nil.',
    ],
    correctOptionIndex: 0,
    explanation:
      'An interface is nil only when both its type and its value are unset. `return e` stores the concrete type `*Err` together with a nil pointer, so `err != nil` is true. The nil check inside `Error` is never reached here. Return a bare `nil` (with no concrete type) when there is no error.',
    highlightLines: [16, 21],
  },
  {
    id: 'q_go_loop_var',
    language: 'go',
    category: 'systems',
    difficulty: 'hard',
    prompt: 'This is built with Go 1.22 or newer. Which statement is true?',
    code: lines(
      'package main',
      '',
      'import (',
      '    "fmt"',
      '    "sync"',
      ')',
      '',
      'func main() {',
      '    jobs := []int{1, 2, 3}',
      '    var wg sync.WaitGroup',
      '    for _, job := range jobs {',
      '        wg.Add(1)',
      '        go func() {',
      '            defer wg.Done()',
      '            fmt.Print(job)',
      '        }()',
      '    }',
      '    wg.Wait()',
      '}',
    ),
    options: [
      'It prints a permutation of 123. Each iteration has its own `job`, and the goroutines are not ordered.',
      'It prints 333. Every goroutine shares the single loop variable `job`.',
      'It prints 123 exactly. The `go` statement waits for the print before the next iteration.',
      'It deadlocks. `Wait` cannot return when `Add` is called inside the loop.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Since Go 1.22, each loop iteration has its own `job` variable, so the closure captures that iteration\'s value rather than one shared variable. The three numbers are each printed once. Scheduling still decides the order, so `312` and `123` are both legal. Go 1.21 and earlier reused one variable and commonly printed `333`. `Wait` returns after the three `Done` calls.',
    highlightLines: [11, 15],
  },
  {
    id: 'q_rs_nll',
    language: 'rust',
    category: 'output',
    difficulty: 'hard',
    prompt: 'On current stable Rust, what happens?',
    code: lines(
      'fn main() {',
      '    let mut x = 1;',
      '    let y = &mut x;',
      '    *y += 1;',
      '    let z = &mut x;',
      '    *z += 1;',
      '    println!("{x}");',
      '}',
    ),
    options: [
      'It prints 3. `y` is last used before `z` is created, so the mutable borrows do not overlap.',
      'It prints 2. The second mutable borrow is ignored.',
      'Compile error: `x` is borrowed mutably by both `y` and `z` at once.',
      'Compile error: `println` moves `x` while `z` still borrows it.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Non-lexical lifetimes end a borrow at its last use, not at the closing brace. `y` is last used on the `*y += 1` line, so the mutable borrow is finished before `z` borrows `x`. The two increments both happen, and the print reads 3. The same code was rejected when borrows lasted until the end of the scope.',
    highlightLines: [3, 4, 5],
  },
  {
    id: 'q_rs_string_concat',
    language: 'rust',
    category: 'systems',
    difficulty: 'medium',
    prompt:
      '`parts` holds tens of thousands of short strings. What dominates the cost of `join_all`?',
    code: lines(
      'fn join_all(parts: &[String]) -> String {',
      '    let mut out = String::new();',
      '    for part in parts {',
      '        out = out + part.as_str();',
      '    }',
      '    out',
      '}',
    ),
    options: [
      'Each `+` allocates a new `String` and copies the whole prefix, so the loop is quadratic.',
      '`String` addition is a rope append, so this is amortized linear and does not copy the prefix.',
      '`as_str()` clones `part`, and those clones dominate the copies of `out`.',
      'It does not compile. `+` moves `out`, so the assignment cannot see it.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`String + &str` takes `out` by value and returns a brand-new allocation containing both pieces. The next iteration copies that growing prefix again. `as_str()` only reborrows `part`. Build one `String` with `with_capacity` and `push_str`, which copies each part once.',
    highlightLines: [4],
  },
  {
    id: 'q_rs_push_borrow',
    language: 'rust',
    category: 'bug',
    difficulty: 'medium',
    prompt: 'What happens when this is compiled?',
    code: lines(
      'fn main() {',
      '    let mut nums = vec![1, 2, 3];',
      '    let first = &nums[0];',
      '    nums.push(4);',
      '    println!("{first}");',
      '}',
    ),
    options: [
      'Compile error: `push` needs a mutable borrow of `nums` while `first` still borrows it.',
      'It prints 1, and the vector becomes `[1, 2, 3, 4]`.',
      'It prints 1, but `first` dangles if `push` reallocates. That is undefined behavior.',
      'It panics at runtime because `push` notices the outstanding borrow.',
    ],
    correctOptionIndex: 0,
    explanation:
      '`first` is still used by `println`, so its shared borrow is live across `push`. `push` needs `&mut nums` and might reallocate, which would invalidate `first`. Safe Rust rejects the overlap at compile time (E0502) instead of allowing a dangling reference. End the borrow before `push`, or clone the element out.',
    highlightLines: [3, 4, 5],
  },
]

assertBank(BANK)

export function toPublic(question: BankQuestion) {
  return {
    id: question.id,
    language: question.language,
    category: question.category,
    difficulty: question.difficulty,
    prompt: question.prompt,
    code: question.code,
    options: [
      question.options[0],
      question.options[1],
      question.options[2],
      question.options[3],
    ] as [string, string, string, string],
  }
}
