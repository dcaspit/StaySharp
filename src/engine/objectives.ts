import type * as t from '@babel/types'
import type { Lesson } from '../types/rpg'

type Node = t.Node

function walk(node: Node | null | undefined, visit: (n: Node) => void) {
  if (!node || typeof node !== 'object' || !('type' in node)) return
  visit(node)
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) walk(child as Node, visit)
    } else if (value && typeof value === 'object' && 'type' in value) {
      walk(value as Node, visit)
    }
  }
}

function some(ast: t.Program, pred: (n: Node) => boolean) {
  let found = false
  walk(ast, (n) => {
    if (pred(n)) found = true
  })
  return found
}

function count(ast: t.Program, pred: (n: Node) => boolean) {
  let n = 0
  walk(ast, (node) => {
    if (pred(node)) n++
  })
  return n
}

function isMemberCall(n: Node, names: string[]) {
  if (n.type !== 'CallExpression' && n.type !== 'OptionalCallExpression') return false
  const callee = n.callee
  if (callee.type !== 'MemberExpression' && callee.type !== 'OptionalMemberExpression') return false
  return callee.property.type === 'Identifier' && names.includes(callee.property.name)
}

function hasTypeRef(ast: t.Program, name: string) {
  return some(
    ast,
    (n) =>
      n.type === 'TSTypeReference' &&
      n.typeName.type === 'Identifier' &&
      n.typeName.name === name,
  )
}

function hasCallName(ast: t.Program, name: string) {
  return some(
    ast,
    (n) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name,
  )
}

const CHECKS: Partial<Record<Lesson, { ok: (ast: t.Program) => boolean; message: string }>> = {
  object: {
    ok: (ast) => some(ast, (n) => n.type === 'ObjectExpression'),
    message: 'Room not cleared: build an object literal to describe this room.',
  },
  interface: {
    ok: (ast) => some(ast, (n) => n.type === 'TSInterfaceDeclaration'),
    message: 'Room not cleared: declare an interface for the dungeon plan.',
  },
  typealias: {
    ok: (ast) => some(ast, (n) => n.type === 'TSTypeAliasDeclaration'),
    message:
      'Room not cleared: add a type alias such as type Step = { dir: Direction; steps: number } before you walk the bridge.',
  },
  optional: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          (n.type === 'TSPropertySignature' && n.optional === true) ||
          (n.type === 'Identifier' && Boolean((n as t.Identifier & { optional?: boolean }).optional)),
      ) || some(ast, (n) => n.type === 'TSTypeOperator' && n.operator === 'readonly'),
    message: 'Use an optional or readonly property in the room schema.',
  },
  nested: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          n.type === 'ObjectExpression' &&
          n.properties.some(
            (p) => p.type === 'ObjectProperty' && p.value.type === 'ObjectExpression',
          ),
      ),
    message: 'Nest one object inside another to model the chamber.',
  },
  destructure: {
    ok: (ast) => some(ast, (n) => n.type === 'ObjectPattern' || n.type === 'ArrayPattern'),
    message: 'Destructure the plan with { } or [ ] before you move.',
  },
  plan: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSInterfaceDeclaration' || n.type === 'TSTypeAliasDeclaration') &&
      some(ast, (n) => n.type === 'ObjectExpression'),
    message: 'Type the dungeon plan with an interface or alias, then follow the object.',
  },
  union: {
    ok: (ast) => some(ast, (n) => n.type === 'TSUnionType'),
    message: 'Annotate a direction or command with a union type.',
  },
  typeof: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'UnaryExpression' && n.operator === 'typeof') ||
      some(ast, (n) => n.type === 'BinaryExpression' && n.operator === 'in'),
    message: 'Narrow a value with typeof or the in operator.',
  },
  discriminant: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSUnionType') &&
      some(
        ast,
        (n) =>
          n.type === 'ObjectExpression' &&
          n.properties.some(
            (p) =>
              p.type === 'ObjectProperty' &&
              ((p.key.type === 'Identifier' && p.key.name === 'kind') ||
                (p.key.type === 'StringLiteral' && p.key.value === 'kind')),
          ),
      ),
    message: 'Build a discriminated union with a kind field.',
  },
  switch: {
    ok: (ast) => some(ast, (n) => n.type === 'SwitchStatement'),
    message: 'Handle each command with an exhaustive switch.',
  },
  tuple: {
    ok: (ast) => some(ast, (n) => n.type === 'TSTupleType'),
    message: 'Store the step as a typed tuple such as [Dir, number].',
  },
  narrow: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'UnaryExpression' && n.operator === 'typeof') ||
      some(ast, (n) => n.type === 'BinaryExpression' && n.operator === 'in') ||
      some(ast, (n) => n.type === 'SwitchStatement'),
    message: 'Narrow the union before choosing a move.',
  },
  fork: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSUnionType') &&
      (some(ast, (n) => n.type === 'SwitchStatement') ||
        some(ast, (n) => n.type === 'UnaryExpression' && n.operator === 'typeof')),
    message: 'Use a union and narrowing or switch to survive the fork.',
  },
  map: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['map'])),
    message: 'Transform the route with .map().',
  },
  filter: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['filter'])),
    message: 'Keep only the needed steps with .filter().',
  },
  reduce: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['reduce'])),
    message: 'Fold the plan into a total with .reduce().',
  },
  find: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['find'])),
    message: 'Locate the next command with .find().',
  },
  some: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['some'])),
    message: 'Test the route with .some().',
  },
  every: {
    ok: (ast) => some(ast, (n) => isMemberCall(n, ['every'])),
    message: 'Confirm every step with .every().',
  },
  pipeline: {
    ok: (ast) =>
      count(ast, (n) => isMemberCall(n, ['map', 'filter', 'reduce', 'find', 'some', 'every'])) >= 2,
    message: 'Chain at least two array methods into a command pipeline.',
  },
  higher: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression') ||
      some(
        ast,
        (n) =>
          n.type === 'CallExpression' &&
          n.arguments.some((a) => a.type === 'Identifier' || a.type === 'ArrowFunctionExpression'),
      ),
    message: 'Pass a function as a value to a higher-order helper.',
  },
  callback: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression') ||
      some(ast, (n) => n.type === 'CallExpression' && n.arguments.some((a) => a.type === 'Identifier')),
    message: 'Supply a callback that performs the dungeon action.',
  },
  closure: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          (n.type === 'FunctionDeclaration' ||
            n.type === 'ArrowFunctionExpression' ||
            n.type === 'FunctionExpression') &&
          Boolean(n.body),
      ) && some(ast, (n) => n.type === 'UpdateExpression' || n.type === 'AssignmentExpression'),
    message: 'Close over a counter so each call remembers its state.',
  },
  defaults: {
    ok: (ast) => some(ast, (n) => n.type === 'AssignmentPattern'),
    message: 'Give a parameter a default value.',
  },
  rest: {
    ok: (ast) => some(ast, (n) => n.type === 'RestElement'),
    message: 'Collect extra steps with a rest parameter.',
  },
  recurse: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'FunctionDeclaration' && Boolean(n.id)) &&
      count(ast, (n) => n.type === 'CallExpression') >= 2,
    message: 'Solve the corridor with a recursive function.',
  },
  compose: {
    ok: (ast) => count(ast, (n) => n.type === 'FunctionDeclaration' || n.type === 'ArrowFunctionExpression') >= 2,
    message: 'Compose at least two helpers to clear the vault.',
  },
  generic: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          (n.type === 'FunctionDeclaration' ||
            n.type === 'TSDeclareFunction' ||
            n.type === 'ArrowFunctionExpression' ||
            n.type === 'FunctionExpression') &&
          Boolean(n.typeParameters),
      ) || some(ast, (n) => n.type === 'TSTypeParameterDeclaration'),
    message: 'Write a generic function with a type parameter <T>.',
  },
  multiparam: {
    ok: (ast) =>
      some(
        ast,
        (n) => n.type === 'TSTypeParameterDeclaration' && n.params.length >= 2,
      ),
    message: 'Use two type parameters, such as <T, U>.',
  },
  wrapper: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          (n.type === 'TSInterfaceDeclaration' || n.type === 'TSTypeAliasDeclaration') &&
          Boolean(n.typeParameters),
      ),
    message: 'Declare a generic interface or wrapper type.',
  },
  constraint: {
    ok: (ast) => some(ast, (n) => n.type === 'TSTypeParameter' && Boolean(n.constraint)),
    message: 'Constrain a type parameter with extends.',
  },
  keyof: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSTypeOperator' && n.operator === 'keyof') ||
      some(ast, (n) => n.type === 'TSIndexedAccessType'),
    message: 'Read a property type with keyof or indexed access T[K].',
  },
  genericpath: {
    ok: (ast) => some(ast, (n) => n.type === 'TSTypeParameterDeclaration'),
    message: 'Reuse a generic helper to walk the path.',
  },
  polymorph: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSTypeParameterDeclaration') &&
      (some(ast, (n) => n.type === 'TSTypeParameter' && Boolean(n.constraint)) ||
        some(ast, (n) => n.type === 'TSTypeOperator' && n.operator === 'keyof')),
    message: 'Combine generics with a constraint or keyof to defeat the titan.',
  },
  klass: {
    ok: (ast) => some(ast, (n) => n.type === 'ClassDeclaration' || n.type === 'ClassExpression'),
    message: 'Declare a class for this navigator.',
  },
  ctor: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ClassDeclaration') &&
      some(ast, (n) => n.type === 'ClassMethod' && n.kind === 'constructor'),
    message: 'Give the class a constructor.',
  },
  fields: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          (n.type === 'ClassProperty' || n.type === 'ClassPrivateProperty' || n.type === 'Identifier') &&
          (Boolean((n as { readonly?: boolean }).readonly) ||
            (n as { accessibility?: string }).accessibility === 'private' ||
            n.type === 'ClassPrivateProperty'),
      ) || some(ast, (n) => n.type === 'TSParameterProperty'),
    message: 'Store state in a private or readonly field.',
  },
  methods: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ClassDeclaration') &&
      some(ast, (n) => n.type === 'ClassMethod' && n.kind === 'method'),
    message: 'Add a method that moves the hero.',
  },
  implements: {
    ok: (ast) => some(ast, (n) => n.type === 'ClassDeclaration' && Boolean(n.implements?.length)),
    message: 'Make the class implement an interface.',
  },
  fsm: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ClassDeclaration') &&
      (some(ast, (n) => n.type === 'SwitchStatement') ||
        some(ast, (n) => n.type === 'AssignmentExpression')),
    message: 'Drive a stateful navigator or finite state machine.',
  },
  automaton: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'ClassDeclaration') &&
      some(ast, (n) => n.type === 'NewExpression'),
    message: 'Instantiate your class and let it clear the forge.',
  },
  record: {
    ok: (ast) => hasTypeRef(ast, 'Record'),
    message: 'Look up commands in a Record table.',
  },
  partial: {
    ok: (ast) => hasTypeRef(ast, 'Partial'),
    message: 'Mark optional updates with Partial<T>.',
  },
  required: {
    ok: (ast) => hasTypeRef(ast, 'Required'),
    message: 'Demand every field with Required<T>.',
  },
  pick: {
    ok: (ast) => hasTypeRef(ast, 'Pick'),
    message: 'Select keys with Pick<T, K>.',
  },
  omit: {
    ok: (ast) => hasTypeRef(ast, 'Omit'),
    message: 'Drop keys with Omit<T, K>.',
  },
  readonly: {
    ok: (ast) =>
      hasTypeRef(ast, 'Readonly') ||
      some(ast, (n) => n.type === 'TSTypeOperator' && n.operator === 'readonly'),
    message: 'Freeze the plan with Readonly<T> or a readonly modifier.',
  },
  utility: {
    ok: (ast) =>
      ['Record', 'Partial', 'Required', 'Pick', 'Omit', 'Readonly', 'ReturnType', 'Parameters'].some((name) =>
        hasTypeRef(ast, name),
      ),
    message: 'Use a utility type to shape the archive lookup.',
  },
  unknown: {
    ok: (ast) => some(ast, (n) => n.type === 'TSUnknownKeyword'),
    message: 'Accept the raw input as unknown and narrow it.',
  },
  predicate: {
    ok: (ast) => some(ast, (n) => n.type === 'TSTypePredicate'),
    message: 'Write a type predicate such as value is Step.',
  },
  trycatch: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TryStatement') &&
      (some(ast, (n) => n.type === 'ThrowStatement') || hasCallName(ast, 'Error')),
    message: 'Guard the route with try/catch and throw.',
  },
  result: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSUnionType') &&
      some(
        ast,
        (n) =>
          n.type === 'ObjectExpression' &&
          n.properties.some(
            (p) =>
              p.type === 'ObjectProperty' &&
              p.key.type === 'Identifier' &&
              (p.key.name === 'ok' || p.key.name === 'kind'),
          ),
      ),
    message: 'Return a Result union such as { ok: true } | { ok: false }.',
  },
  validate: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'IfStatement') &&
      (some(ast, (n) => n.type === 'TSTypePredicate') ||
        some(ast, (n) => n.type === 'UnaryExpression' && n.operator === 'typeof') ||
        some(ast, (n) => n.type === 'TSUnknownKeyword')),
    message: 'Validate the command before executing the move.',
  },
  defend: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TryStatement' || n.type === 'TSTypePredicate' || n.type === 'IfStatement'),
    message: 'Defend the move with a check, predicate, or try/catch.',
  },
  stalker: {
    ok: (ast) =>
      (some(ast, (n) => n.type === 'TSUnknownKeyword') || some(ast, (n) => n.type === 'TSTypePredicate')) &&
      (some(ast, (n) => n.type === 'TryStatement') || some(ast, (n) => n.type === 'IfStatement')),
    message: 'Narrow unknown input and handle failure before the last door.',
  },
  mapped: {
    ok: (ast) => some(ast, (n) => n.type === 'TSMappedType'),
    message: 'Build a mapped type with { [K in ...]: ... }.',
  },
  conditional: {
    ok: (ast) => some(ast, (n) => n.type === 'TSConditionalType'),
    message: 'Choose a type with a conditional T extends U ? X : Y.',
  },
  template: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSTemplateLiteralType') ||
      some(ast, (n) => n.type === 'TSLiteralType' && n.literal.type === 'TemplateLiteral'),
    message: 'Name the route with a template literal type.',
  },
  satisfies: {
    ok: (ast) => some(ast, (n) => n.type === 'TSSatisfiesExpression'),
    message: 'Check the plan with satisfies.',
  },
  asconst: {
    ok: (ast) =>
      some(
        ast,
        (n) =>
          n.type === 'TSAsExpression' &&
          n.typeAnnotation.type === 'TSTypeReference' &&
          n.typeAnnotation.typeName.type === 'Identifier' &&
          n.typeAnnotation.typeName.name === 'const',
      ),
    message: 'Lock the route with as const.',
  },
  combine: {
    ok: (ast) =>
      some(ast, (n) => n.type === 'TSTypeParameterDeclaration' || n.type === 'ClassDeclaration') &&
      (some(ast, (n) => n.type === 'TSMappedType' || n.type === 'TSConditionalType') ||
        some(ast, (n) => n.type === 'SwitchStatement' || n.type === 'TSSatisfiesExpression')),
    message: 'Combine generics or state with a typed routing plan.',
  },
  grandmaster: {
    ok: (ast) =>
      (some(ast, (n) => n.type === 'TSMappedType') ||
        some(ast, (n) => n.type === 'TSConditionalType') ||
        some(ast, (n) => n.type === 'TSSatisfiesExpression') ||
        some(ast, (n) => n.type === 'TSAsExpression')) &&
      some(ast, (n) => n.type === 'TSTypeParameterDeclaration' || n.type === 'ClassDeclaration' || n.type === 'FunctionDeclaration'),
    message: 'Use advanced types and a reusable helper to defeat the Grandmaster.',
  },
}

export function checkLesson(lesson: Lesson, ast: t.Program): string | null {
  const check = CHECKS[lesson]
  if (!check) return null
  return check.ok(ast) ? null : check.message
}

export function lessonRequiresConstruct(lesson: Lesson) {
  return lesson in CHECKS || ['types', 'loop', 'condition', 'function', 'array'].includes(lesson)
}
