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
    if (!question.optionExplanations || !question.fix) {
      throw new Error(`${question.id} needs optionExplanations and a fix.`)
    }
    for (const letter of ['A', 'B', 'C', 'D']) {
      const note = question.optionExplanations[letter]
      if (typeof note !== 'string' || note.trim() === '') {
        throw new Error(`${question.id} is missing an explanation for ${letter}.`)
      }
    }
    const fixLine = question.fix.removeLine
    if (!Number.isInteger(fixLine) || fixLine < 1 || fixLine > rowCount) {
      throw new Error(`${question.id} fix removeLine ${fixLine} is outside 1–${rowCount}.`)
    }
    if (question.fix.replacement.trim() === '' || question.fix.replacement.includes('\n')) {
      throw new Error(`${question.id} fix replacement must be a single non-empty line.`)
    }
    if (question.fix.note.trim() === '') {
      throw new Error(`${question.id} fix needs a note.`)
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

const QUESTIONS: readonly BankQuestion[] = [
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

const NOTES: Record<
  string,
  { optionExplanations: Record<string, string>; fix: BankQuestion['fix'] }
> = {
  q_ts_microtasks: {
    optionExplanations: {
      A: 'C and A run first, the await queues B, and D is queued after that, so B logs before D.',
      B: 'B does not run before E. The await yields, and E runs while the stack is still clearing.',
      C: 'A is not first. `logs.push("C")` runs before `run()` is called.',
      D: 'A runs before E, inside the synchronous start of `run()`.',
    },
    fix: {
      removeLine: 5,
      replacement: '  await Promise.resolve(); // rest of run is a microtask',
      note: 'Awaiting a resolved promise queues B. It does not run inline before E.',
    },
  },
  q_ts_foreach_async: {
    optionExplanations: {
      A: '`forEach` starts the async callbacks and drops the promises, so `return` runs while `results` is still empty.',
      B: 'An async callback is legal. `forEach` does not throw, and it does not wait.',
      C: '`const` blocks reassignment, not `push`. The array can still grow.',
      D: '`fetchUser` is called with one id. The bug is the missing await, not the argument.',
    },
    fix: {
      removeLine: 11,
      replacement: '  for (const id of ids) {',
      note: '`for...of` can await each user. `forEach` ignores the promise it gets back.',
    },
  },
  q_ts_unique_includes: {
    optionExplanations: {
      A: '`includes` walks every id already kept, so n distinct ids cost about n² comparisons.',
      B: 'The sort is not the dominant cost, and instability would not reorder unique numbers.',
      C: '`a - b` is fine for these ids. The extra passes are inside `includes`.',
      D: '`push` is amortized constant time. The quadratic work is the scan.',
    },
    fix: {
      removeLine: 4,
      replacement: '    if (seen.add(n)) out.push(n);',
      note: 'A `Set` records seen ids in expected linear time. `includes` rescans the prefix.',
    },
  },
  q_ts_checkout_gateway: {
    optionExplanations: {
      A: 'A `PaymentGateway` port keeps `charge` closed. Each provider is an adapter registered outside.',
      B: 'Another branch is another edit to `charge`. That is the modification this change is meant to avoid.',
      C: '`any` hides the mismatch and still leaves every SDK call inside `CheckoutService`.',
      D: '`Order` should not know how Stripe and Adyen are called.',
    },
    fix: {
      removeLine: 3,
      replacement: '    return this.gateway.charge(order);',
      note: 'Depend on a port. Register each provider adapter outside `CheckoutService`.',
    },
  },
  q_py_mutable_default: {
    optionExplanations: {
      A: 'The default list is created once, so `second` is that same list with both tags.',
      B: 'The default is not rebuilt on each call. Both calls share one list.',
      C: 'The second call appends. It does not return the first result unchanged.',
      D: 'A list is a legal default. The surprise is that it is shared, not that it is rejected.',
    },
    fix: {
      removeLine: 1,
      replacement: 'def add_tag(item, tags=None):',
      note: 'Create the list inside the function when `tags` is `None`. The default is built once.',
    },
  },
  q_py_loop_closure: {
    optionExplanations: {
      A: 'Each lambda reads the name `i` after the loop, and the loop leaves `i` at 2.',
      B: 'The lambdas did not capture 0, 1, and 2. They captured the variable.',
      C: '`range(3)` stops at 2. It never assigns 3.',
      D: 'The final value is 2, not 0.',
    },
    fix: {
      removeLine: 3,
      replacement: '    funcs.append(lambda i=i: i)',
      note: 'The default argument binds this iteration. A bare lambda reads `i` later.',
    },
  },
  q_py_gather_order: {
    optionExplanations: {
      A: 'One thread runs `a` until it awaits, then `b` until it awaits, then each continuation.',
      B: '`gather` starts both workers. It does not finish one before starting the next.',
      C: 'The lowercase logs happen before each await, so they come first.',
      D: 'Nothing here is multi-threaded. The order is fixed by the await points.',
    },
    fix: {
      removeLine: 8,
      replacement: '        await asyncio.sleep(0)  # yields the thread',
      note: '`sleep(0)` is the suspension point. `gather` does not run the workers on two threads.',
    },
  },
  q_py_bare_except: {
    optionExplanations: {
      A: 'Auth failures, billing failures, and bugs all look the same, so callers cannot react differently.',
      B: 'Calling `auth` inside `try` is ordinary. The file imports fine.',
      C: 'A dict is a legal return. The problem is the collapsed failure mode, not the shape of the body.',
      D: '`charge` is called as a normal function. It does not have to be a generator.',
    },
    fix: {
      removeLine: 5,
      replacement: '    except BillingError:',
      note: 'Catch the error you can handle here. Let unexpected exceptions surface.',
    },
  },
  q_swift_retain_cycle: {
    optionExplanations: {
      A: 'The closure retains the room, and the room retains the closure, so dropping the owner does not free it.',
      B: 'Storing the closure retains it. It does not become nil just because it is optional.',
      C: 'Reading `name` is legal. `self` is a class, and the closure keeps it alive.',
      D: '`start()` can assign `onUpdate`. A class method does not need to be `mutating`.',
    },
    fix: {
      removeLine: 6,
      replacement: '        onUpdate = { [weak self] in',
      note: 'A weak capture breaks the cycle. The closure should then allow for a nil `self`.',
    },
  },
  q_swift_array_cow: {
    optionExplanations: {
      A: '`append` copies the buffer for `b`, so `a` still has 3 elements and `b` has 4.',
      B: '`b` is not an alias. The shared buffer lasts only until the mutation.',
      C: '`append` changes `b`. `a.count` stays 3.',
      D: 'The new element is on `b`, so `b` is the longer array.',
    },
    fix: {
      removeLine: 3,
      replacement: 'b.append(4) // copies; a is unchanged',
      note: '`Array` is copy-on-write. The append copies the buffer, so `a` still has three elements.',
    },
  },
  q_swift_actor_counter: {
    optionExplanations: {
      A: 'The actor runs the increments one at a time, and both finish before `current()` is read.',
      B: 'Actor isolation prevents the lost update. The two writes do not race.',
      C: '`async let` starts the calls immediately. The print waits on both.',
      D: '`async let` is legal against an actor. The calls are queued, not rejected.',
    },
    fix: {
      removeLine: 9,
      replacement: '    async let first: Void = counter.increment() // queued on the actor',
      note: 'The calls can be outstanding together. The actor still applies them one at a time.',
    },
  },
  q_kt_checkout_ports: {
    optionExplanations: {
      A: 'Put the rule in a use case that takes a user port and a payment port. The HTTP client is an adapter.',
      B: 'Retrofit defaults still run the rule through the network interface, which tests cannot fake cheaply.',
      C: 'A replaceable base URL still makes HTTP-shaped calls. The discount stays tied to the socket.',
      D: 'A catch-all hides real failures and does not move the rule to a place tests can call.',
    },
    fix: {
      removeLine: 5,
      replacement: '        return payments.pay(cart, pricing.discount(user))',
      note: 'The gold-tier rule belongs in the use case. `OrderApi` stays an adapter behind the port.',
    },
  },
  q_kt_lazy_sequence: {
    optionExplanations: {
      A: '`map` waits for `toList()`, and `add` runs first, so the sequence sees `"d"`.',
      B: 'The list is not snapshotted at `asSequence()`. The terminal operation walks it later.',
      C: '`uppercase()` does run. The lazy part is when, not whether.',
      D: 'Nothing mutates the list during iteration, so there is no concurrent modification.',
    },
    fix: {
      removeLine: 3,
      replacement: '    val view = items.asSequence().map { it.uppercase() } // at toList()',
      note: 'The `map` is lazy. `toList()` walks the list after `add("d")`, so D is included.',
    },
  },
  q_kt_runblocking: {
    optionExplanations: {
      A: 'The parent loop never suspends, so it finishes, then the child runs. Both increments land.',
      B: 'There is no interleaving here. `runBlocking` is one thread, and neither loop yields.',
      C: '`join` waits for the child. It does not cancel it.',
      D: '`join` suspends. It does not block the thread that has to run the child.',
    },
    fix: {
      removeLine: 8,
      replacement: '    repeat(1_000) { value++ } // no yield, so this finishes first',
      note: 'Without a suspension point the parent loop runs straight through. The child runs at `join`.',
    },
  },
  q_go_slice_append: {
    optionExplanations: {
      A: '`append` fits in the spare capacity and overwrites `nums[2]`, so `nums` becomes `[1 2 99 4]`.',
      B: '`nums` is not left intact. `head` shares its backing array.',
      C: '`out` has three elements, but `nums` keeps a fourth, and that fourth was overwritten.',
      D: 'The slice has spare capacity. `append` does not panic. It writes into the shared array.',
    },
    fix: {
      removeLine: 6,
      replacement: '    head := nums[:2:2]',
      note: 'The extra index caps capacity at 2, so `append` allocates instead of overwriting `nums`.',
    },
  },
  q_go_nil_interface: {
    optionExplanations: {
      A: 'The interface holds a type (`*Err`) and a nil pointer, so it is not a nil interface.',
      B: 'Returning the nil pointer is not the same as returning a nil error.',
      C: '`*Err` implements `error`, including a nil pointer of that type.',
      D: 'The comparison is legal. It is true because the interface value is not nil.',
    },
    fix: {
      removeLine: 16,
      replacement: '    return nil',
      note: 'Return a bare nil. `return e` stores `(*Err, nil)`, and that interface is not nil.',
    },
  },
  q_go_loop_var: {
    optionExplanations: {
      A: 'Each iteration has its own `job` since Go 1.22, and the prints are not ordered.',
      B: 'That was the Go 1.21 behavior. A current toolchain does not share one loop variable.',
      C: '`go` does not wait for the print. `123` is one legal order, not the only one.',
      D: '`Add` and `Done` are paired three times. `Wait` returns when the group is finished.',
    },
    fix: {
      removeLine: 11,
      replacement: '    for _, job := range jobs { // per-iteration job',
      note: 'Go 1.22 gives each iteration its own `job`. The goroutines still race on order.',
    },
  },
  q_rs_nll: {
    optionExplanations: {
      A: '`y` is last used before `z` is created, so the mutable borrows do not overlap. The print is 3.',
      B: 'Both increments run. The second borrow is not ignored.',
      C: 'The borrows would overlap only if `y` were still used after `z` is created.',
      D: '`println` borrows `x` after `z` is last used. It does not move `x`.',
    },
    fix: {
      removeLine: 4,
      replacement: '    *y += 1; // last use of y',
      note: 'The mutable borrow ends at this use, so the next line may borrow `x` again.',
    },
  },
  q_rs_string_concat: {
    optionExplanations: {
      A: 'Each `+` allocates a new `String` and copies the whole prefix, so the loop is quadratic.',
      B: '`String` is not a rope. `+` copies both pieces into a new allocation.',
      C: '`as_str()` reborrows `part`. It does not clone it.',
      D: 'The assignment is how `+` is used. It compiles, and the cost is the copying.',
    },
    fix: {
      removeLine: 4,
      replacement: '        out.push_str(part);',
      note: '`push_str` copies each part once. `+` allocates and recopies the prefix every iteration.',
    },
  },
  q_rs_push_borrow: {
    optionExplanations: {
      A: '`first` still borrows `nums` when `push` needs `&mut nums`, so this is a compile error.',
      B: 'It does not compile, so it does not print 1.',
      C: 'Safe Rust rejects the overlap. It does not hand you a dangling pointer.',
      D: 'The check is at compile time. `push` does not panic because of the borrow.',
    },
    fix: {
      removeLine: 3,
      replacement: '    let first = nums[0];',
      note: 'Copy the `i32` out. `push` can then borrow `nums`, and `first` is no longer a borrow.',
    },
  },
}

export const BANK: readonly BankQuestion[] = QUESTIONS.map((question) => {
  const notes = NOTES[question.id]
  if (!notes?.optionExplanations || !notes.fix) {
    throw new Error(`${question.id} is missing reading notes.`)
  }
  return {
    ...question,
    optionExplanations: notes.optionExplanations,
    fix: notes.fix,
  }
})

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
