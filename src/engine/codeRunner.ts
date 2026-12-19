import { parse } from '@babel/parser'
import type * as t from '@babel/types'
import type { QuestNode } from '../types/rpg'
import { Dungeon, isDirection, type Frame } from './dungeon'

type Scalar = string | number | boolean
type Value = Scalar | Scalar[]
type Binding = { value: Value; mutable: boolean; annotation?: string }
type Scope = Map<string, Binding>
const commands = new Set(['move', 'jump', 'attack', 'enemyAhead', 'openDoor'])
const fail = (message: string): never => {
  throw new Error(message)
}
function scalar(value: Value): Scalar {
  if (Array.isArray(value)) return fail('Use one value at a time, not an entire array.')
  return value
}
function matches(type: string, value: Value): boolean {
  if (type.endsWith('[]')) return Array.isArray(value) && value.every((v) => matches(type.slice(0, -2), v))
  return type === 'Direction' ? isDirection(value) : typeof value === type
}
function typeName(type: t.TSType): string {
  switch (type.type) {
    case 'TSNumberKeyword':
      return 'number'
    case 'TSStringKeyword':
      return 'string'
    case 'TSBooleanKeyword':
      return 'boolean'
    case 'TSArrayType':
      return typeName(type.elementType) + '[]'
    case 'TSTypeReference':
      if (type.typeName.type === 'Identifier' && type.typeName.name === 'Direction') return 'Direction'
  }
  return fail('Use number, string, boolean, Direction or an array of these types.')
}
function annotation(id: t.Identifier) {
  const a = id.typeAnnotation
  return a?.type === 'TSTypeAnnotation' ? typeName(a.typeAnnotation) : undefined
}
function bind(scope: Scope, id: t.Identifier, value: Value, mutable = false) {
  const name = id.name
  if (commands.has(name) || scope.has(name)) fail(`“${name}” is already defined. Choose a different name.`)
  const type = annotation(id)
  if (type && !matches(type, value))
    fail(
      `${name} expects ${type}, not ${Array.isArray(value) ? 'an array' : typeof value}. ${type === 'number' ? 'Write numbers without quotes.' : ''}`,
    )
  scope.set(name, { value, mutable, annotation: type })
}
function lineOf(n: t.Node) {
  return n.loc?.start.line ?? 1
}

// A bounded interpreter, not eval/transpilation. Only explicitly handled AST
// nodes can affect the simulated board; learner code never runs as JS.
export function runProgram(room: QuestNode, code: string): Frame[] {
  const game = new Dungeon(room)
  const globals: Scope = new Map()
  const functions = new Map<string, t.FunctionDeclaration>()
  let line = 1,
    budget = 2000,
    depth = 0
  const typedMoves = new Map<Binding, number>()
  let loopPasses = 0,
    guarded = false,
    calls = 0,
    routeMoves = 0
  function tick(n: t.Node) {
    line = lineOf(n)
    if (--budget < 0)
      fail('Execution limit reached. Check that your loop counter changes and has a stopping condition.')
  }
  function number(value: Value): number {
    return typeof value === 'number' ? value : fail('Expected a number. Use 4, not "4".')
  }
  function watch(scope: Scope) {
    game.variables = Array.from(scope)
      .slice(-4)
      .map(([name, ref]) => {
        const value = Array.isArray(ref.value)
          ? '[' + ref.value.length + ' items]'
          : JSON.stringify(ref.value)
        return name.slice(0, 24) + ' = ' + value.slice(0, 28)
      })
  }
  function read(n: t.Node, scope: Scope): Value {
    tick(n)
    switch (n.type) {
      case 'NumericLiteral':
      case 'BooleanLiteral':
      case 'StringLiteral':
        return n.value
      case 'Identifier':
        return (
          scope.get(n.name)?.value ??
          fail(`Unknown name “${n.name}”. Declare it first, or put a direction in quotes.`)
        )
      case 'ArrayExpression':
        return n.elements.map((el) => (el ? scalar(read(el, scope)) : fail('Fill each array position.')))
      case 'UnaryExpression': {
        const value = read(n.argument, scope)
        if (n.operator === '!' && typeof value === 'boolean') return !value
        if (n.operator === '-') return -number(value)
        break
      }
      case 'BinaryExpression': {
        const a = read(n.left, scope),
          b = read(n.right, scope)
        switch (n.operator) {
          case '===':
            return a === b
          case '!==':
            return a !== b
          case '<':
            return number(a) < number(b)
          case '>':
            return number(a) > number(b)
          case '<=':
            return number(a) <= number(b)
          case '>=':
            return number(a) >= number(b)
          case '+':
            return number(a) + number(b)
          case '-':
            return number(a) - number(b)
          case '*':
            return number(a) * number(b)
        }
        break
      }
      case 'CallExpression':
        if (n.callee.type === 'Identifier' && n.callee.name === 'enemyAhead') {
          if (n.arguments.length) fail('Call enemyAhead() without arguments.')
          watch(scope)
          return game.enemyAhead(line)
        }
    }
    return fail('Unsupported expression. Try a literal, variable, numeric comparison or enemyAhead().')
  }
  function call(n: t.CallExpression, scope: Scope) {
    if (n.callee.type !== 'Identifier' || n.typeParameters)
      return fail('Call a command directly, for example move("right", 2).')
    watch(scope)
    const name = n.callee.name
    const args = n.arguments.map((a) => read(a, scope))
    line = lineOf(n)
    if (name === 'move') {
      const [dir, steps = 1] = args
      if (!isDirection(dir) || args.length > 2)
        return fail('Use move("right", 2). Directions: "up", "down", "left", "right".')
      const count = number(steps)
      if (!Number.isInteger(count) || count < 1 || count > 100)
        fail('Move a whole number of tiles from 1 to 100.')
      if (n.arguments[1]?.type === 'Identifier') {
        const ref = scope.get(n.arguments[1].name)
        if (ref?.annotation === 'number' && !ref.mutable) typedMoves.set(ref, (typedMoves.get(ref) ?? 0) + 1)
      }
      game.move(line, dir, count)
    } else if (name === 'jump' || name === 'attack') {
      const dir = args[0] ?? game.board.facing
      if (!isDirection(dir) || args.length > 1)
        return fail(`Use ${name}() or supply one direction in quotes.`)
      if (name === 'jump') game.move(line, dir, 1, true)
      else game.attack(line, dir)
    } else if (name === 'openDoor') {
      if (args.length) fail('Call openDoor() without arguments.')
      game.open(line)
    } else if (name === 'enemyAhead') {
      read(n, scope)
    } else {
      const fn = functions.get(name)
      if (!fn) return fail(`Unknown command “${name}”. Check the spelling in Commands.`)
      if (args.length !== fn.params.length) fail(`${name} expects ${fn.params.length} argument(s).`)
      if (++depth > 8) fail('Too many nested function calls. Check for recursion.')
      const local = new Map(globals)
      fn.params.forEach((p, i) => {
        if (p.type !== 'Identifier') return fail('Use a simple parameter name.')
        local.delete(p.name)
        bind(local, p, args[i])
      })
      const before = game.frames.length
      execute(fn.body, local)
      if (
        game.frames.length > before &&
        fn.params.some((p) => p.type === 'Identifier' && annotation(p) === 'number')
      )
        calls++
      depth--
    }
  }
  function expression(n: t.Expression, scope: Scope) {
    tick(n)
    if (n.type === 'CallExpression') return call(n, scope)
    if (n.type === 'UpdateExpression' || n.type === 'AssignmentExpression') {
      const id = n.type === 'UpdateExpression' ? n.argument : n.left
      if (id.type !== 'Identifier') return fail('Update a named variable.')
      const ref = scope.get(id.name)
      if (!ref?.mutable) return fail(`Use let to declare ${id.name} before updating it.`)
      if (n.type === 'UpdateExpression') ref.value = number(ref.value) + (n.operator === '++' ? 1 : -1)
      else {
        const value = read(n.right, scope)
        if (n.operator === '+=') ref.value = number(ref.value) + number(value)
        else if (n.operator === '=' && matches(ref.annotation ?? typeof ref.value, value)) ref.value = value
        else fail('Use = with a value of the same type, or += with numbers.')
      }
      return
    }
    fail('Expected a function call. Remember the parentheses, for example jump().')
  }
  function test(n: t.Expression, scope: Scope) {
    const value = read(n, scope)
    return typeof value === 'boolean'
      ? value
      : fail('A condition needs a boolean, such as enemyAhead() or i < 3.')
  }
  function execute(n: t.Statement, scope: Scope): void {
    tick(n)
    if (n.type === 'EmptyStatement') return
    if (game.board.opened) fail('The door is already open. Place openDoor() last.')
    switch (n.type) {
      case 'ExpressionStatement':
        return expression(n.expression, scope)
      case 'BlockStatement': {
        const local = new Map(scope)
        for (const s of n.body) execute(s, local)
        return
      }
      case 'VariableDeclaration': {
        if (n.kind !== 'const' && n.kind !== 'let') fail('Declare variables with const or let.')
        for (const decl of n.declarations) {
          if (decl.id.type !== 'Identifier' || !decl.init)
            return fail('Give the variable a name and initial value.')
          bind(scope, decl.id, read(decl.init, scope), n.kind === 'let')
        }
        return
      }
      case 'IfStatement': {
        const start = game.frames.length
        const pass = test(n.test, scope)
        const checked = game.frames.length > start && game.frames.at(-1)?.action === 'check'
        const before = game.board.guards
        if (pass) execute(n.consequent, scope)
        else if (n.alternate) execute(n.alternate, scope)
        if (game.board.guards > before && checked) guarded = true
        return
      }
      case 'ForStatement': {
        if (n.init?.type !== 'VariableDeclaration' || !n.test || !n.update)
          return fail('Try for (let i = 0; i < 3; i++) { ... }.')
        const local = new Map(scope)
        execute(n.init, local)
        let passes = 0
        while (test(n.test, local)) {
          const before = game.frames.length
          execute(n.body, local)
          if (game.frames.length > before) passes++
          expression(n.update, local)
        }
        loopPasses = Math.max(loopPasses, passes)
        return
      }
      case 'ForOfStatement': {
        const id = n.left.type === 'VariableDeclaration' && n.left.declarations[0].id
        const route = read(n.right, scope)
        if (!id || id.type !== 'Identifier' || !Array.isArray(route) || n.await)
          return fail('Use for (const dir of route) with an array.')
        for (const dir of route) {
          const local = new Map(scope)
          bind(local, id, dir)
          const before = game.frames.length
          execute(n.body, local)
          if (game.frames.slice(before).some((f) => f.action === 'move' && f.facing === dir)) routeMoves++
        }
        return
      }
      case 'FunctionDeclaration': {
        if (
          !n.id ||
          scope !== globals ||
          n.async ||
          n.generator ||
          n.typeParameters ||
          commands.has(n.id.name)
        )
          return fail('Define a named function outside any loop or block.')
        if (
          n.returnType &&
          (n.returnType.type !== 'TSTypeAnnotation' || n.returnType.typeAnnotation.type !== 'TSVoidKeyword')
        )
          fail('Dungeon functions perform actions. Use : void.')
        functions.set(n.id.name, n)
        return
      }
      default:
        fail('That statement is not part of these lessons. Try the examples in Commands.')
    }
  }
  try {
    if (code.length > 10000) fail('Keep your program under 10,000 characters.')
    const { program } = parse(code, { plugins: ['typescript'], sourceType: 'script' })
    for (const statement of program.body) execute(statement, globals)
    if (!game.board.opened) fail('Your program ended before the exit. Call openDoor() beside the door.')
    if (room.lesson === 'types' && ![...typedMoves.values()].some((count) => count >= 2))
      fail('Use the same const with a : number annotation in both moves.')
    if (room.lesson === 'loop' && loopPasses < 2) fail('Repeat the staircase pattern inside a for loop.')
    if (room.lesson === 'condition' && !guarded)
      fail('Use an if condition with enemyAhead() to decide when to attack.')
    if (room.lesson === 'function' && calls < 2)
      fail('Call your function with a typed number parameter twice.')
    if (room.lesson === 'array' && routeMoves < 2)
      fail('Use a for…of loop to move through your array of directions.')
  } catch (error) {
    const loc = (error as { loc?: { line: number } }).loc
    const message = error instanceof Error ? error.message : 'Check your syntax.'
    const raw = loc && code.split('\n')[loc.line - 1]?.trim()
    const syntax =
      raw && /^(?:go|move|jump|attack|open)\s+/i.test(raw)
        ? 'Commands are function calls. Try move("right", 4); or openDoor();'
        : 'TypeScript: ' + message.replace(/ \(\d+:\d+\)$/, '')
    if (game.board.opened) {
      game.board.opened = false
      game.frames = game.frames.filter((f) => !f.opened)
    }
    game.emit(loc?.line ?? line, 'error', loc ? syntax : message)
  }
  return game.frames
}
