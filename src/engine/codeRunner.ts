import { parse } from '@babel/parser'
import type * as t from '@babel/types'
import type { QuestNode } from '../types/rpg'
import { Dungeon, isDirection, type Frame } from './dungeon'
import { checkLesson } from './objectives'

const SOURCE_LIMIT = 12_000
const STEP_BUDGET = 8_000
const CALL_DEPTH = 24

type Primitive = string | number | boolean | null | undefined
type FnValue = {
  kind: 'fn'
  name?: string
  params: t.Function['params']
  body: t.BlockStatement | t.Expression
  env: Env
  isArrow: boolean
}
type ClassValue = {
  kind: 'class'
  name: string
  node: t.ClassDeclaration | t.ClassExpression
  env: Env
}
type Instance = {
  kind: 'instance'
  className: string
  klass: ClassValue
  fields: Map<string, RuntimeValue>
}
type Obj = { kind: 'object'; props: Map<string, RuntimeValue> }
type ErrVal = { kind: 'error'; message: string }
export type RuntimeValue = Primitive | RuntimeValue[] | Obj | FnValue | ClassValue | Instance | ErrVal

type Binding = { value: RuntimeValue; mutable: boolean; annotation?: string }
class Env {
  vars = new Map<string, Binding>()
  parent: Env | null
  constructor(parent: Env | null = null) {
    this.parent = parent
  }
  child() {
    return new Env(this)
  }
  get(name: string): Binding | undefined {
    return this.vars.get(name) ?? this.parent?.get(name)
  }
  hasLocal(name: string) {
    return this.vars.has(name)
  }
}

const commands = new Set(['move', 'jump', 'attack', 'enemyAhead', 'openDoor'])
const fail = (message: string): never => {
  throw new Error(message)
}

class ReturnSignal {
  value: RuntimeValue
  constructor(value: RuntimeValue) {
    this.value = value
  }
}
class BreakSignal {}
class ContinueSignal {}
class ThrowSignal {
  value: RuntimeValue
  constructor(value: RuntimeValue) {
    this.value = value
  }
}

function isObj(value: RuntimeValue): value is Obj {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as Obj).kind === 'object')
}
function isFn(value: RuntimeValue): value is FnValue {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as FnValue).kind === 'fn')
}
function isClass(value: RuntimeValue): value is ClassValue {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as ClassValue).kind === 'class')
}
function isInstance(value: RuntimeValue): value is Instance {
  return Boolean(
    value && typeof value === 'object' && !Array.isArray(value) && (value as Instance).kind === 'instance',
  )
}
function isErr(value: RuntimeValue): value is ErrVal {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as ErrVal).kind === 'error')
}

function makeObj(entries: [string, RuntimeValue][] = []): Obj {
  return { kind: 'object', props: new Map(entries) }
}

function typeName(type: t.TSType): string | undefined {
  switch (type.type) {
    case 'TSNumberKeyword':
      return 'number'
    case 'TSStringKeyword':
      return 'string'
    case 'TSBooleanKeyword':
      return 'boolean'
    case 'TSArrayType': {
      const inner = typeName(type.elementType)
      return inner ? inner + '[]' : undefined
    }
    case 'TSTypeReference':
      if (type.typeName.type === 'Identifier' && type.typeName.name === 'Direction') return 'Direction'
      return undefined
    default:
      return undefined
  }
}

function annotationOf(node: { typeAnnotation?: t.TSTypeAnnotation | null } | t.Identifier) {
  const a = 'typeAnnotation' in node ? node.typeAnnotation : undefined
  return a?.type === 'TSTypeAnnotation' ? typeName(a.typeAnnotation) : undefined
}

function matches(type: string | undefined, value: RuntimeValue): boolean {
  if (!type) return true
  if (type.endsWith('[]'))
    return Array.isArray(value) && value.every((v) => matches(type.slice(0, -2), v))
  if (type === 'Direction') return isDirection(value)
  if (type === 'number' || type === 'string' || type === 'boolean') return typeof value === type
  return true
}

function lineOf(n: t.Node) {
  return n.loc?.start.line ?? 1
}

function display(value: RuntimeValue): string {
  if (Array.isArray(value)) return '[' + value.length + ' items]'
  if (isObj(value)) return '{object}'
  if (isFn(value)) return 'function'
  if (isClass(value)) return 'class ' + value.name
  if (isInstance(value)) return value.className
  if (isErr(value)) return 'Error'
  return JSON.stringify(value)
}

function truthy(value: RuntimeValue): boolean {
  if (value === null || value === undefined || value === false || value === 0 || value === '') return false
  return true
}

function keyOf(value: RuntimeValue): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  return fail('Use a string or number as a property key.')
}

function erase(n: t.Node): t.Node {
  if (
    n.type === 'TSAsExpression' ||
    n.type === 'TSSatisfiesExpression' ||
    n.type === 'TSNonNullExpression' ||
    n.type === 'TSTypeAssertion' ||
    n.type === 'TSInstantiationExpression'
  )
    return erase(n.expression)
  return n
}

// A bounded interpreter, not eval/transpilation. Only explicitly handled AST
// nodes can affect the simulated board; learner code never runs as JS.
export function runProgram(room: QuestNode, code: string): Frame[] {
  const game = new Dungeon(room)
  const globals = new Env()
  let line = 1
  let budget = STEP_BUDGET
  let depth = 0
  const typedMoves = new Map<Binding, number>()
  let loopPasses = 0
  let guarded = false
  let routeMoves = 0

  function tick(n: t.Node) {
    line = lineOf(n)
    if (--budget < 0)
      fail('Execution limit reached. Check that your loop counter changes and has a stopping condition.')
  }

  function number(value: RuntimeValue): number {
    return typeof value === 'number' ? value : fail('Expected a number. Use 4, not "4".')
  }

  function watch(env: Env) {
    const rows: [string, Binding][] = []
    let cur: Env | null = env
    while (cur) {
      rows.push(...cur.vars)
      cur = cur.parent
    }
    game.variables = rows.slice(0, 4).map(([name, ref]) => name.slice(0, 24) + ' = ' + display(ref.value).slice(0, 28))
  }

  function bind(env: Env, id: t.Identifier, value: RuntimeValue, mutable = false) {
    const name = id.name
    if (commands.has(name) || env.hasLocal(name)) fail(`“${name}” is already defined. Choose a different name.`)
    const type = annotationOf(id)
    if (type && !matches(type, value))
      fail(
        `${name} expects ${type}, not ${Array.isArray(value) ? 'an array' : typeof value}. ${type === 'number' ? 'Write numbers without quotes.' : ''}`,
      )
    env.vars.set(name, { value, mutable, annotation: type })
  }

  function bindPattern(env: Env, pattern: t.LVal | t.VoidPattern, value: RuntimeValue, mutable: boolean) {
    if (pattern.type === 'Identifier') {
      bind(env, pattern, value, mutable)
      return
    }
    if (pattern.type === 'ObjectPattern') {
      if (!isObj(value) && !isInstance(value)) return fail('Destructure an object.')
      for (const prop of pattern.properties) {
        if (prop.type === 'RestElement') return fail('Object rest is not part of these lessons.')
        const key =
          prop.key.type === 'Identifier'
            ? prop.key.name
            : prop.key.type === 'StringLiteral'
              ? prop.key.value
              : fail('Use a simple property name.')
        const next = getProp(value, key)
        if (prop.value.type === 'AssignmentPattern') {
          const fallback = next === undefined ? evalExpr(prop.value.right, env) : next
          bindPattern(env, prop.value.left, fallback, mutable)
        } else bindPattern(env, prop.value as t.LVal, next, mutable)
      }
      return
    }
    if (pattern.type === 'ArrayPattern') {
      if (!Array.isArray(value)) return fail('Destructure an array.')
      pattern.elements.forEach((el, i) => {
        if (!el) return
        if (el.type === 'RestElement') {
          if (el.argument.type !== 'Identifier' && el.argument.type !== 'ArrayPattern' && el.argument.type !== 'ObjectPattern')
            return fail('Give the variable a name and initial value.')
          bindPattern(env, el.argument as t.LVal, value.slice(i), mutable)
          return
        }
        if (el.type === 'AssignmentPattern') {
          const fallback = value[i] === undefined ? evalExpr(el.right, env) : value[i]
          bindPattern(env, el.left, fallback, mutable)
          return
        }
        bindPattern(env, el, value[i], mutable)
      })
      return
    }
    fail('Give the variable a name and initial value.')
  }

  function getProp(target: RuntimeValue, key: string): RuntimeValue {
    if (Array.isArray(target)) {
      if (key === 'length') return target.length
      const i = Number(key)
      return Number.isInteger(i) ? target[i] : undefined
    }
    if (typeof target === 'string' && key === 'length') return target.length
    if (isObj(target)) return target.props.get(key)
    if (isInstance(target)) {
      if (target.fields.has(key)) return target.fields.get(key)
      const method = findMethod(target.klass, key)
      if (method) {
        return {
          kind: 'fn',
          name: key,
          params: method.params,
          body: method.body,
          env: target.klass.env,
          isArrow: false,
        }
      }
    }
    if (isErr(target) && key === 'message') return target.message
    return undefined
  }

  function setProp(target: RuntimeValue, key: string, value: RuntimeValue) {
    if (Array.isArray(target)) {
      const i = Number(key)
      if (!Number.isInteger(i) || i < 0) fail('Use a whole-number array index.')
      target[i] = value
      return
    }
    if (isObj(target)) {
      target.props.set(key, value)
      return
    }
    if (isInstance(target)) {
      target.fields.set(key, value)
      return
    }
    fail('Set a property on an object or array.')
  }

  function findMethod(klass: ClassValue, name: string): t.ClassMethod | undefined {
    return klass.node.body.body.find(
      (m): m is t.ClassMethod => m.type === 'ClassMethod' && m.kind === 'method' && propName(m.key, m.computed) === name,
    )
  }

  function propName(key: t.Expression | t.PrivateName, computed: boolean, env?: Env): string {
    if (key.type === 'PrivateName') return '#' + key.id.name
    if (!computed && key.type === 'Identifier') return key.name
    if (key.type === 'StringLiteral' || key.type === 'NumericLiteral') return String(key.value)
    if (computed && env) return keyOf(evalExpr(key as t.Expression, env))
    return fail('Use a simple property name.')
  }

  function evalExpr(raw: t.Node, env: Env, thisVal?: RuntimeValue): RuntimeValue {
    const n = erase(raw) as t.Expression
    tick(n)
    switch (n.type) {
      case 'NumericLiteral':
      case 'BooleanLiteral':
      case 'StringLiteral':
        return n.value
      case 'NullLiteral':
        return null
      case 'Identifier':
        if (n.name === 'undefined') return undefined
        if (n.name === 'NaN') return Number.NaN
        return env.get(n.name)?.value ?? fail(`Unknown name “${n.name}”. Declare it first, or put a direction in quotes.`)
      case 'ThisExpression':
        return thisVal ?? fail('Use this only inside a class.')
      case 'ArrayExpression':
        return n.elements.flatMap((el) => {
          if (!el) return [undefined]
          if (el.type === 'SpreadElement') {
            const spread = evalExpr(el.argument, env, thisVal)
            if (!Array.isArray(spread)) fail('Spread an array.')
            return spread
          }
          return [evalExpr(el, env, thisVal)]
        })
      case 'ObjectExpression': {
        const obj = makeObj()
        for (const prop of n.properties) {
          if (prop.type === 'SpreadElement') {
            const spread = evalExpr(prop.argument, env, thisVal)
            if (!isObj(spread) && !isInstance(spread)) return fail('Spread an object.')
            const source = isObj(spread) ? spread.props : (spread as Instance).fields
            for (const [k, v] of source) obj.props.set(k, v)
            continue
          }
          if (prop.type !== 'ObjectProperty') return fail('Use plain object properties.')
          const key = propName(prop.key, prop.computed, env)
          const value =
            prop.shorthand && prop.value.type === 'Identifier'
              ? evalExpr(prop.value, env, thisVal)
              : evalExpr(prop.value as t.Expression, env, thisVal)
          obj.props.set(key, value)
        }
        return obj
      }
      case 'MemberExpression':
      case 'OptionalMemberExpression': {
        const object = evalExpr(n.object, env, thisVal)
        if (n.optional && (object === null || object === undefined)) return undefined
        const key = n.computed
          ? keyOf(evalExpr(n.property, env, thisVal))
          : n.property.type === 'Identifier'
            ? n.property.name
            : n.property.type === 'PrivateName'
              ? '#' + n.property.id.name
              : fail('Use a simple property name.')
        return getProp(object, key)
      }
      case 'UnaryExpression': {
        if (n.operator === 'typeof') {
          if (n.argument.type === 'Identifier' && !env.get(n.argument.name) && !commands.has(n.argument.name))
            return 'undefined'
          const value = evalExpr(n.argument, env, thisVal)
          if (Array.isArray(value) || isObj(value) || isInstance(value) || value === null) return 'object'
          if (isFn(value) || isClass(value)) return 'function'
          return typeof value
        }
        const value = evalExpr(n.argument, env, thisVal)
        if (n.operator === '!' ) return !truthy(value)
        if (n.operator === '-') return -number(value)
        if (n.operator === '+') return number(value)
        if (n.operator === 'void') return undefined
        break
      }
      case 'BinaryExpression': {
        if (n.operator === 'in') {
          const key = keyOf(evalExpr(n.left, env, thisVal))
          const obj = evalExpr(n.right, env, thisVal)
          if (isObj(obj)) return obj.props.has(key)
          if (isInstance(obj)) return obj.fields.has(key) || Boolean(findMethod(obj.klass, key))
          if (Array.isArray(obj)) return key === 'length' || (Number.isInteger(Number(key)) && Number(key) < obj.length)
          return false
        }
        if (n.operator === 'instanceof') {
          const left = evalExpr(n.left, env, thisVal)
          const right = evalExpr(n.right, env, thisVal)
          return isInstance(left) && isClass(right) && left.className === right.name
        }
        const a = evalExpr(n.left, env, thisVal)
        const b = evalExpr(n.right, env, thisVal)
        switch (n.operator) {
          case '===':
            return a === b
          case '!==':
            return a !== b
          case '==':
            return a == b
          case '!=':
            return a != b
          case '<':
            return number(a) < number(b)
          case '>':
            return number(a) > number(b)
          case '<=':
            return number(a) <= number(b)
          case '>=':
            return number(a) >= number(b)
          case '+':
            if (typeof a === 'string' || typeof b === 'string') return String(a ?? '') + String(b ?? '')
            return number(a) + number(b)
          case '-':
            return number(a) - number(b)
          case '*':
            return number(a) * number(b)
          case '/':
            return number(a) / number(b)
          case '%':
            return number(a) % number(b)
        }
        break
      }
      case 'LogicalExpression': {
        const left = evalExpr(n.left, env, thisVal)
        if (n.operator === '&&') return truthy(left) ? evalExpr(n.right, env, thisVal) : left
        if (n.operator === '||') return truthy(left) ? left : evalExpr(n.right, env, thisVal)
        if (n.operator === '??') return left === null || left === undefined ? evalExpr(n.right, env, thisVal) : left
        break
      }
      case 'ConditionalExpression':
        return truthy(evalExpr(n.test, env, thisVal))
          ? evalExpr(n.consequent, env, thisVal)
          : evalExpr(n.alternate, env, thisVal)
      case 'ArrowFunctionExpression':
      case 'FunctionExpression':
        return {
          kind: 'fn',
          name: n.type === 'FunctionExpression' ? n.id?.name : undefined,
          params: n.params,
          body: n.body,
          env,
          isArrow: n.type === 'ArrowFunctionExpression',
        }
      case 'CallExpression':
      case 'OptionalCallExpression':
        return callExpr(n, env, thisVal)
      case 'NewExpression':
        return construct(n, env, thisVal)
      case 'AssignmentExpression':
        return assign(n, env, thisVal)
      case 'UpdateExpression':
        return update(n, env, thisVal)
      case 'SequenceExpression': {
        let last: RuntimeValue = undefined
        for (const expr of n.expressions) last = evalExpr(expr, env, thisVal)
        return last
      }
      case 'TemplateLiteral': {
        let out = ''
        n.quasis.forEach((q, i) => {
          out += q.value.cooked ?? q.value.raw
          if (n.expressions[i]) out += String(evalExpr(n.expressions[i], env, thisVal) ?? '')
        })
        return out
      }
    }
    return fail('Unsupported expression. Try a literal, variable, numeric comparison or enemyAhead().')
  }

  function evalArgs(args: t.CallExpression['arguments'], env: Env, thisVal?: RuntimeValue): RuntimeValue[] {
    const out: RuntimeValue[] = []
    for (const arg of args) {
      if (arg.type === 'SpreadElement') {
        const spread = evalExpr(arg.argument, env, thisVal)
        if (!Array.isArray(spread)) return fail('Spread an array of arguments.')
        out.push(...spread)
      } else if (arg.type === 'ArgumentPlaceholder') fail('Fill each argument.')
      else out.push(evalExpr(arg, env, thisVal))
    }
    return out
  }

  function callExpr(n: t.CallExpression | t.OptionalCallExpression, env: Env, thisVal?: RuntimeValue): RuntimeValue {
    const callee = erase(n.callee)
    if (callee.type === 'Identifier' && callee.name === 'enemyAhead') {
      if (n.arguments.length) fail('Call enemyAhead() without arguments.')
      watch(env)
      return game.enemyAhead(line)
    }
    if (callee.type === 'Identifier' && commands.has(callee.name)) {
      runCommand(callee.name, n, env, thisVal)
      return undefined
    }
    if (callee.type === 'Identifier' && callee.name === 'Array' && n.arguments.length === 0) return []
    if (
      callee.type === 'MemberExpression' &&
      callee.object.type === 'Identifier' &&
      callee.object.name === 'Array' &&
      callee.property.type === 'Identifier' &&
      callee.property.name === 'isArray'
    ) {
      return Array.isArray(evalArgs(n.arguments, env, thisVal)[0])
    }
    if (
      callee.type === 'MemberExpression' &&
      callee.object.type === 'Identifier' &&
      callee.object.name === 'Object' &&
      callee.property.type === 'Identifier'
    ) {
      const target = evalArgs(n.arguments, env, thisVal)[0]
      const entries = objectEntries(target)
      if (callee.property.name === 'keys') return entries.map(([k]) => k)
      if (callee.property.name === 'values') return entries.map(([, v]) => v)
      if (callee.property.name === 'entries') return entries.map(([k, v]) => [k, v])
    }
    if (callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') {
      const object = evalExpr(callee.object, env, thisVal)
      if (callee.optional && (object === null || object === undefined)) return undefined
      const method = callee.computed
        ? keyOf(evalExpr(callee.property, env, thisVal))
        : callee.property.type === 'Identifier'
          ? callee.property.name
          : fail('Call a named method.')
      return callMethod(object, method, evalArgs(n.arguments, env, thisVal), env, n)
    }
    if (callee.type === 'Identifier' && !env.get(callee.name))
      return fail(`Unknown command “${callee.name}”. Check the spelling in Commands.`)
    const fn = evalExpr(callee, env, thisVal)
    if (!isFn(fn)) return fail(`Unknown command “${callee.type === 'Identifier' ? callee.name : 'value'}”. Check the spelling in Commands.`)
    return invoke(fn, evalArgs(n.arguments, env, thisVal), fn.isArrow ? thisVal : undefined, n)
  }

  function objectEntries(target: RuntimeValue): [string, RuntimeValue][] {
    if (isObj(target)) return [...target.props]
    if (isInstance(target)) return [...target.fields]
    if (Array.isArray(target)) return target.map((v, i) => [String(i), v])
    return fail('Pass an object to Object.keys, Object.values or Object.entries.')
  }

  function callMethod(
    object: RuntimeValue,
    method: string,
    args: RuntimeValue[],
    env: Env,
    n: t.Node,
  ): RuntimeValue {
    if (Array.isArray(object)) return arrayMethod(object, method, args, env, n)
    if (typeof object === 'string') {
      if (method === 'includes') return object.includes(String(args[0] ?? ''))
      if (method === 'indexOf') return object.indexOf(String(args[0] ?? ''))
      if (method === 'slice') return object.slice(Number(args[0] ?? 0), args[1] === undefined ? undefined : Number(args[1]))
    }
    const fn = getProp(object, method)
    if (isFn(fn)) return invoke(fn, args, object, n)
    return fail(`Unknown command “${method}”. Check the spelling in Commands.`)
  }

  function arrayMethod(
    arr: RuntimeValue[],
    method: string,
    args: RuntimeValue[],
    _env: Env,
    n: t.Node,
  ): RuntimeValue {
    const cb = args[0]
    const callCb = (item: RuntimeValue, i: number, extra?: RuntimeValue) => {
      if (!isFn(cb)) return fail('Pass a function to this array method.')
      return invoke(cb, extra === undefined ? [item, i, arr] : [extra, item, i, arr], undefined, n)
    }
    switch (method) {
      case 'map':
        return arr.map((item, i) => callCb(item, i))
      case 'filter':
        return arr.filter((item, i) => truthy(callCb(item, i)))
      case 'forEach':
        arr.forEach((item, i) => {
          callCb(item, i)
        })
        return undefined
      case 'find':
        return arr.find((item, i) => truthy(callCb(item, i)))
      case 'some':
        return arr.some((item, i) => truthy(callCb(item, i)))
      case 'every':
        return arr.every((item, i) => truthy(callCb(item, i)))
      case 'reduce': {
        if (!isFn(cb)) return fail('Pass a function to this array method.')
        let acc = args.length > 1 ? args[1] : arr[0]
        const start = args.length > 1 ? 0 : 1
        if (arr.length === 0 && args.length < 2) fail('Reduce an empty array with an initial value.')
        for (let i = start; i < arr.length; i++) acc = invoke(cb, [acc, arr[i], i, arr], undefined, n)
        return acc
      }
      case 'slice':
        return arr.slice(args[0] === undefined ? 0 : number(args[0]), args[1] === undefined ? undefined : number(args[1]))
      case 'concat':
        return arr.concat(...args.map((a) => (Array.isArray(a) ? a : [a])))
      case 'push':
        arr.push(...args)
        return arr.length
      case 'pop':
        return arr.pop()
      case 'shift':
        return arr.shift()
      case 'includes':
        return arr.includes(args[0])
      case 'indexOf':
        return arr.indexOf(args[0])
      default: {
        const fn = getProp(arr, method)
        if (isFn(fn)) return invoke(fn, args, arr, n)
        return fail(`Unknown command “${method}”. Check the spelling in Commands.`)
      }
    }
  }

  function invoke(fn: FnValue, args: RuntimeValue[], thisVal: RuntimeValue | undefined, n: t.Node): RuntimeValue {
    if (++depth > CALL_DEPTH) fail('Too many nested function calls. Check for recursion.')
    const local = fn.env.child()
    bindParams(local, fn.params, args)
    if (!fn.isArrow && thisVal !== undefined) local.vars.set('this', { value: thisVal, mutable: false })
    try {
      if (fn.body.type === 'BlockStatement') {
        execute(fn.body, local, thisVal)
        return undefined
      }
      return evalExpr(fn.body, local, thisVal)
    } catch (error) {
      if (error instanceof ReturnSignal) return error.value
      throw error
    } finally {
      depth--
      line = lineOf(n)
    }
  }

  function bindParams(env: Env, params: t.Function['params'], args: RuntimeValue[]) {
    params.forEach((param, i) => {
      if (param.type === 'RestElement') {
        bindPattern(env, param.argument, args.slice(i), true)
        return
      }
      if (param.type === 'AssignmentPattern') {
        const value = args[i] === undefined ? evalExpr(param.right, env) : args[i]
        bindPattern(env, param.left, value, true)
        return
      }
      if (param.type === 'TSParameterProperty') {
        fail('Use a simple parameter name.')
      }
      bindPattern(env, param, args[i], true)
    })
  }

  function construct(n: t.NewExpression, env: Env, thisVal?: RuntimeValue): RuntimeValue {
    if (n.callee.type === 'Identifier' && n.callee.name === 'Error') {
      const args = evalArgs(n.arguments, env, thisVal)
      return { kind: 'error', message: String(args[0] ?? 'Error') }
    }
    const klassVal = evalExpr(n.callee, env, thisVal)
    if (!isClass(klassVal)) return fail('Use new with a class name.')
    const instance: Instance = {
      kind: 'instance',
      className: klassVal.name,
      klass: klassVal,
      fields: new Map(),
    }
    for (const member of klassVal.node.body.body) {
      if (member.type === 'ClassProperty' || member.type === 'ClassPrivateProperty') {
        const key =
          member.type === 'ClassPrivateProperty'
            ? '#' + member.key.id.name
            : propName(member.key, member.computed, env)
        instance.fields.set(key, member.value ? evalExpr(member.value, klassVal.env, instance) : undefined)
      }
    }
    const ctor = klassVal.node.body.body.find(
      (m): m is t.ClassMethod => m.type === 'ClassMethod' && m.kind === 'constructor',
    )
    if (ctor) {
      const fn: FnValue = {
        kind: 'fn',
        name: 'constructor',
        params: ctor.params,
        body: ctor.body,
        env: klassVal.env,
        isArrow: false,
      }
      invoke(fn, evalArgs(n.arguments, env, thisVal), instance, n)
    }
    return instance
  }

  function assign(n: t.AssignmentExpression, env: Env, thisVal?: RuntimeValue): RuntimeValue {
    const value = evalExpr(n.right, env, thisVal)
    return writeTarget(n.left, value, n.operator, env, thisVal)
  }

  function update(n: t.UpdateExpression, env: Env, thisVal?: RuntimeValue): RuntimeValue {
    const current = readTarget(n.argument, env, thisVal)
    const next = number(current) + (n.operator === '++' ? 1 : -1)
    writeTarget(n.argument, next, '=', env, thisVal)
    return n.prefix ? next : current
  }

  function readTarget(target: t.Expression | t.MemberExpression | t.OptionalMemberExpression, env: Env, thisVal?: RuntimeValue) {
    const n = erase(target)
    if (n.type === 'Identifier') {
      const ref = env.get(n.name)
      if (!ref) return fail(`Unknown name “${n.name}”. Declare it first, or put a direction in quotes.`)
      return ref.value
    }
    return evalExpr(n, env, thisVal)
  }

  function writeTarget(
    target: t.LVal | t.Expression,
    value: RuntimeValue,
    operator: string,
    env: Env,
    thisVal?: RuntimeValue,
  ): RuntimeValue {
    const n = erase(target)
    if (n.type === 'Identifier') {
      const ref = env.get(n.name)
      if (!ref?.mutable) return fail(`Use let to declare ${n.name} before updating it.`)
      let next = value
      if (operator === '+=')
        next =
          typeof ref.value === 'string' || typeof value === 'string'
            ? String(ref.value ?? '') + String(value ?? '')
            : number(ref.value) + number(value)
      else if (operator === '-=') next = number(ref.value) - number(value)
      else if (operator !== '=') fail('Use = with a value of the same type, or += with numbers.')
      if (operator === '=' && !matches(ref.annotation, next) && ref.annotation)
        fail('Use = with a value of the same type, or += with numbers.')
      ref.value = next
      return next
    }
    if (n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') {
      const object = evalExpr(n.object, env, thisVal)
      const key = n.computed
        ? keyOf(evalExpr(n.property, env, thisVal))
        : n.property.type === 'Identifier'
          ? n.property.name
          : n.property.type === 'PrivateName'
            ? '#' + n.property.id.name
            : fail('Use a simple property name.')
      let next = value
      if (operator === '+=') next = number(getProp(object, key)) + number(value)
      setProp(object, key, next)
      return next
    }
    return fail('Update a named variable.')
  }

  function runCommand(
    name: string,
    n: t.CallExpression | t.OptionalCallExpression,
    env: Env,
    thisVal?: RuntimeValue,
  ) {
    watch(env)
    const args = evalArgs(n.arguments, env, thisVal)
    line = lineOf(n)
    if (name === 'move') {
      const [dir, steps = 1] = args
      if (!isDirection(dir) || args.length > 2)
        return fail('Use move("right", 2). Directions: "up", "down", "left", "right".')
      const count = number(steps)
      if (!Number.isInteger(count) || count < 1 || count > 100)
        fail('Move a whole number of tiles from 1 to 100.')
      const rawArg = n.arguments[1]
      if (rawArg && rawArg.type === 'Identifier') {
        const ref = env.get(rawArg.name)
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
      game.enemyAhead(line)
    }
  }

  function test(n: t.Expression, env: Env, thisVal?: RuntimeValue) {
    const value = evalExpr(n, env, thisVal)
    if (typeof value === 'boolean') return value
    if (room.order <= 7) return fail('A condition needs a boolean, such as enemyAhead() or i < 3.')
    return truthy(value)
  }

  function execute(n: t.Statement, env: Env, thisVal?: RuntimeValue): void {
    tick(n)
    if (n.type === 'EmptyStatement') return
    if (
      n.type === 'TSInterfaceDeclaration' ||
      n.type === 'TSTypeAliasDeclaration' ||
      n.type === 'TSDeclareFunction' ||
      n.type === 'TSEnumDeclaration'
    )
      return
    if (game.board.opened && n.type !== 'ReturnStatement') fail('The door is already open. Place openDoor() last.')
    switch (n.type) {
      case 'ExpressionStatement':
        evalExpr(n.expression, env, thisVal)
        return
      case 'BlockStatement': {
        const local = env.child()
        for (const s of n.body) execute(s, local, thisVal)
        return
      }
      case 'VariableDeclaration': {
        if (n.kind !== 'const' && n.kind !== 'let') fail('Declare variables with const or let.')
        for (const decl of n.declarations) {
          if (!decl.init) return fail('Give the variable a name and initial value.')
          bindPattern(env, decl.id, evalExpr(decl.init, env, thisVal), n.kind === 'let')
        }
        return
      }
      case 'IfStatement': {
        const start = game.frames.length
        const pass = test(n.test, env, thisVal)
        const checked = game.frames.length > start && game.frames.at(-1)?.action === 'check'
        const before = game.board.guards
        if (pass) execute(n.consequent, env, thisVal)
        else if (n.alternate) execute(n.alternate, env, thisVal)
        if (game.board.guards > before && checked) guarded = true
        return
      }
      case 'ForStatement': {
        if (n.init?.type !== 'VariableDeclaration' || !n.test || !n.update)
          return fail('Try for (let i = 0; i < 3; i++) { ... }.')
        const local = env.child()
        execute(n.init, local, thisVal)
        let passes = 0
        while (test(n.test, local, thisVal)) {
          const before = game.frames.length
          try {
            execute(n.body, local, thisVal)
          } catch (error) {
            if (error instanceof ContinueSignal) {
              /* next */
            } else if (error instanceof BreakSignal) break
            else throw error
          }
          if (game.frames.length > before) passes++
          evalExpr(n.update, local, thisVal)
        }
        loopPasses = Math.max(loopPasses, passes)
        return
      }
      case 'ForOfStatement': {
        const route = evalExpr(n.right, env, thisVal)
        if (!Array.isArray(route) || n.await) return fail('Use for (const dir of route) with an array.')
        for (const item of route) {
          const local = env.child()
          if (n.left.type === 'VariableDeclaration') {
            const id = n.left.declarations[0]?.id
            if (!id) return fail('Use for (const dir of route) with an array.')
            bindPattern(local, id, item, n.left.kind === 'let')
          } else bindPattern(local, n.left, item, true)
          const before = game.frames.length
          try {
            execute(n.body, local, thisVal)
          } catch (error) {
            if (error instanceof ContinueSignal) continue
            if (error instanceof BreakSignal) break
            throw error
          }
          if (typeof item === 'string' && game.frames.slice(before).some((f) => f.action === 'move' && f.facing === item))
            routeMoves++
        }
        return
      }
      case 'FunctionDeclaration': {
        if (!n.id || n.async || n.generator || commands.has(n.id.name))
          return fail('Define a named function outside any loop or block.')
        if (
          room.order <= 7 &&
          n.returnType &&
          (n.returnType.type !== 'TSTypeAnnotation' || n.returnType.typeAnnotation.type !== 'TSVoidKeyword')
        )
          fail('Dungeon functions perform actions. Use : void.')
        if (env.hasLocal(n.id.name) || commands.has(n.id.name))
          fail(`“${n.id.name}” is already defined. Choose a different name.`)
        env.vars.set(n.id.name, {
          value: {
            kind: 'fn',
            name: n.id.name,
            params: n.params,
            body: n.body,
            env,
            isArrow: false,
          },
          mutable: false,
        })
        return
      }
      case 'ClassDeclaration': {
        if (!n.id) return fail('Give the class a name.')
        env.vars.set(n.id.name, {
          value: { kind: 'class', name: n.id.name, node: n, env },
          mutable: false,
        })
        return
      }
      case 'ReturnStatement':
        throw new ReturnSignal(n.argument ? evalExpr(n.argument, env, thisVal) : undefined)
      case 'BreakStatement':
        throw new BreakSignal()
      case 'ContinueStatement':
        throw new ContinueSignal()
      case 'SwitchStatement': {
        const disc = evalExpr(n.discriminant, env, thisVal)
        let matched = false
        try {
          for (const c of n.cases) {
            if (!matched) {
              if (!c.test) matched = true
              else matched = evalExpr(c.test, env, thisVal) === disc
            }
            if (matched) for (const s of c.consequent) execute(s, env, thisVal)
          }
        } catch (error) {
          if (!(error instanceof BreakSignal)) throw error
        }
        return
      }
      case 'TryStatement': {
        try {
          execute(n.block, env, thisVal)
        } catch (error) {
          if (error instanceof ReturnSignal || error instanceof BreakSignal || error instanceof ContinueSignal)
            throw error
          if (!n.handler) {
            if (n.finalizer) execute(n.finalizer, env, thisVal)
            throw error
          }
          const local = env.child()
          const thrown =
            error instanceof ThrowSignal
              ? error.value
              : ({ kind: 'error', message: error instanceof Error ? error.message : 'Error' } satisfies ErrVal)
          if (n.handler.param) bindPattern(local, n.handler.param, thrown, true)
          execute(n.handler.body, local, thisVal)
        }
        if (n.finalizer) execute(n.finalizer, env, thisVal)
        return
      }
      case 'ThrowStatement': {
        throw new ThrowSignal(evalExpr(n.argument, env, thisVal))
      }
      case 'WhileStatement':
        return fail('That statement is not part of these lessons. Try the examples in Commands.')
      default:
        return fail('That statement is not part of these lessons. Try the examples in Commands.')
    }
  }

  try {
    if (code.length > 10000 && room.order <= 7) fail('Keep your program under 10,000 characters.')
    if (code.length > SOURCE_LIMIT) fail('Keep your program under 12,000 characters.')
    const { program } = parse(code, { plugins: ['typescript'], sourceType: 'script' })
    for (const statement of program.body) execute(statement, globals)
    if (!game.board.opened) fail('Your program ended before the exit. Call openDoor() beside the door.')
    if (room.lesson === 'types' && ![...typedMoves.values()].some((count) => count >= 2))
      fail('Use the same const with a : number annotation in both moves.')
    if (room.lesson === 'loop' && loopPasses < 2) fail('Repeat the staircase pattern inside a for loop.')
    if (room.lesson === 'condition' && !guarded)
      fail('Use an if condition with enemyAhead() to decide when to attack.')
    if (room.lesson === 'function') {
      // Original check: function with typed number param called twice and produced frames.
      // We approximate by requiring a function declaration with a number annotation and two calls.
      const fns = program.body.filter((s): s is t.FunctionDeclaration => s.type === 'FunctionDeclaration')
      const typed = fns.some((fn) =>
        fn.params.some((p) => p.type === 'Identifier' && annotationOf(p) === 'number'),
      )
      const callCount = countCalls(program, fns.map((f) => f.id?.name).filter(Boolean) as string[])
      if (!typed || callCount < 2) fail('Call your function with a typed number parameter twice.')
    }
    if (room.lesson === 'array' && routeMoves < 2)
      fail('Use a for…of loop to move through your array of directions.')
    const objective = checkLesson(room.lesson, program)
    if (objective) fail(objective)
  } catch (error) {
    const thrownError =
      error instanceof ThrowSignal
        ? new Error(isErr(error.value) ? error.value.message : String(error.value))
        : error
    const loc = (thrownError as { loc?: { line: number } }).loc
    const message = thrownError instanceof Error ? thrownError.message : 'Check your syntax.'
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

function countCalls(ast: t.Program, names: string[]) {
  let n = 0
  const walk = (node: t.Node | null | undefined) => {
    if (!node || typeof node !== 'object' || !('type' in node)) return
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && names.includes(node.callee.name)) n++
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach((child) => walk(child as t.Node))
      else if (value && typeof value === 'object' && 'type' in value) walk(value as t.Node)
    }
  }
  walk(ast)
  return n
}
