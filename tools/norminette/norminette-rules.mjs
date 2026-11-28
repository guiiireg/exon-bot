const function_nodes = [
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
];
const function_selector =
  'FunctionDeclaration, FunctionExpression, ArrowFunctionExpression';
const loop_nodes = [
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
];
const snake_case = /^#?\p{Ll}[\p{Ll}\p{N}]*(?:_[\p{Ll}\p{N}]+)*$/u;
const pascal_case = /^\p{Lu}[\p{L}\p{N}]*$/u;
const native_methods = ['toString', 'toLocaleString', 'valueOf', 'toJSON'];
const symbol_methods = [
  'asyncIterator',
  'hasInstance',
  'iterator',
  'match',
  'matchAll',
  'replace',
  'search',
  'split',
  'toPrimitive',
  'dispose',
  'asyncDispose',
];

function check_name(context, node, expected) {
  if (!(expected === 'class' ? pascal_case : snake_case).test(node.name))
    context.report({
      node,
      messageId: expected === 'class' ? 'class' : 'snake',
    });
}

function is_external_source(source) {
  return (
    !source.startsWith('.') &&
    !source.startsWith('/') &&
    !source.startsWith('#')
  );
}

function is_require(node) {
  return (
    node?.type === 'CallExpression' &&
    node.callee.type === 'Identifier' &&
    node.callee.name === 'require' &&
    node.arguments.length === 1 &&
    typeof node.arguments[0].value === 'string'
  );
}

function is_external_destructure(node, identifier) {
  const pattern = node.id;
  const external =
    is_require(node.init) && is_external_source(node.init.arguments[0].value);
  if (!external || pattern.type !== 'ObjectPattern') return false;
  return pattern.properties.some(
    (property) =>
      property.type === 'Property' &&
      !property.computed &&
      property.key.name === identifier.name &&
      (property.value === identifier || property.value.left === identifier),
  );
}

function check_bindings(context, node) {
  const variables = context.sourceCode.getDeclaredVariables(node);
  const expected =
    node.init?.type === 'ClassExpression' && node.id.type === 'Identifier'
      ? 'class'
      : 'snake';
  for (const variable of variables) {
    for (const identifier of variable.identifiers) {
      if (!is_external_destructure(node, identifier))
        check_name(context, identifier, expected);
    }
  }
}

function check_import(context, node) {
  const imported_name = node.imported?.name ?? node.imported?.value;
  const binding = node.local;
  if (
    imported_name === binding.name &&
    is_external_source(node.parent.source.value)
  )
    return;
  if (
    (pascal_case.test(imported_name ?? '') ||
      node.type === 'ImportDefaultSpecifier') &&
    pascal_case.test(binding.name)
  )
    return;
  check_name(context, binding, 'snake');
}

function is_symbol_method(key) {
  return (
    key.type === 'MemberExpression' &&
    key.object.name === 'Symbol' &&
    symbol_methods.includes(
      key.computed ? key.property.value : key.property.name,
    )
  );
}

function check_method(context, node, external_methods) {
  const key = node.key ?? node.property;
  const name =
    key.type === 'PrivateIdentifier' ? '#' + key.name : (key.name ?? key.value);
  if (node.kind === 'constructor' || (node.computed && is_symbol_method(key)))
    return;
  if (node.computed && key.type !== 'Literal') return;
  if (
    typeof name === 'string' &&
    !snake_case.test(name) &&
    !external_methods.includes(name) &&
    !native_methods.includes(name)
  )
    context.report({ node: key, messageId: 'snake' });
}

function check_assigned_method(context, node, external_methods) {
  if (
    node.left.type === 'MemberExpression' &&
    function_nodes.includes(node.right.type)
  )
    check_method(context, node.left, external_methods);
}

function create_naming(context) {
  const external_methods = context.options[0]?.external_methods ?? [];
  return {
    ClassDeclaration: (node) => {
      if (node.id) check_name(context, node.id, 'class');
    },
    ClassExpression: (node) => {
      if (node.id) check_name(context, node.id, 'class');
    },
    [function_selector]: (node) => check_function_name(context, node),
    VariableDeclarator: (node) => check_bindings(context, node),
    CatchClause: (node) => check_bindings(context, node),
    AssignmentExpression: (node) =>
      check_assigned_method(context, node, external_methods),
    'ImportSpecifier, ImportDefaultSpecifier, ImportNamespaceSpecifier': (
      node,
    ) => check_import(context, node),
    ['MethodDefinition, Property[method=true], Property[kind=get], Property[kind=set], ' +
    'Property[value.type=FunctionExpression], Property[value.type=ArrowFunctionExpression], ' +
    'PropertyDefinition[value.type=FunctionExpression], PropertyDefinition[value.type=ArrowFunctionExpression]']:
      (node) => check_method(context, node, external_methods),
  };
}

function check_function_name(context, node) {
  const variables = context.sourceCode.getDeclaredVariables(node);
  if (node.id) check_name(context, node.id, 'snake');
  for (const variable of variables) {
    for (const definition of variable.defs) {
      if (definition.type === 'Parameter')
        check_name(context, definition.name, 'snake');
    }
  }
}

function physical_lines(node) {
  const location = function_content(node).loc;
  return location.end.line - location.start.line + 1;
}

function create_length(context) {
  return {
    [function_selector](node) {
      const line_count = physical_lines(node);
      if (line_count > 40)
        context.report({
          node,
          messageId: 'length',
          data: { count: line_count },
        });
    },
  };
}

function find_function(node) {
  let ancestor = node.parent;
  while (ancestor && !function_nodes.includes(ancestor.type))
    ancestor = ancestor.parent;
  return ancestor;
}

function is_loop_header(node) {
  const parent = node.parent;
  return (
    (parent.type === 'ForStatement' && parent.init === node) ||
    (['ForInStatement', 'ForOfStatement'].includes(parent.type) &&
      parent.left === node)
  );
}

function is_initial_declaration(node, owner) {
  const statements = owner.body.body;
  if (node.parent !== owner.body || !Array.isArray(statements)) return false;
  return statements
    .slice(0, statements.indexOf(node))
    .every(
      (statement) =>
        Boolean(statement.directive) ||
        [
          'VariableDeclaration',
          'FunctionDeclaration',
          'EmptyStatement',
        ].includes(statement.type),
    );
}

function create_declarations(context) {
  return {
    VariableDeclaration(node) {
      const owner = find_function(node);
      if (
        owner &&
        !is_loop_header(node) &&
        !is_initial_declaration(node, owner)
      )
        context.report({ node, messageId: 'declaration' });
    },
  };
}

function create_loops(context) {
  return {
    [loop_nodes.join(', ')](node) {
      let ancestor = node.parent;
      let depth = 1;
      while (ancestor && !function_nodes.includes(ancestor.type)) {
        if (loop_nodes.includes(ancestor.type)) depth += 1;
        ancestor = ancestor.parent;
      }
      if (depth > 3) context.report({ node, messageId: 'loops' });
    },
  };
}

function is_declarative_expression(node) {
  if (!node) return true;
  switch (node.type) {
    case 'Literal':
    case 'Identifier':
    case 'ClassExpression':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return true;
    case 'ArrayExpression':
      return node.elements.every(is_declarative_expression);
    case 'ObjectExpression':
      return node.properties.every(
        (property) =>
          property.type === 'Property' &&
          (!property.computed || is_declarative_expression(property.key)) &&
          is_declarative_expression(property.value),
      );
    case 'TemplateLiteral':
      return node.expressions.length === 0;
    case 'UnaryExpression':
      return node.operator !== 'delete' && node.argument.type === 'Literal';
    default:
      return false;
  }
}

function is_declarative_binding(node) {
  if (!node) return true;
  switch (node.type) {
    case 'Identifier':
      return true;
    case 'ObjectPattern':
      return node.properties.every((property) =>
        property.type === 'RestElement'
          ? is_declarative_binding(property.argument)
          : (!property.computed || is_declarative_expression(property.key)) &&
            is_declarative_binding(property.value),
      );
    case 'ArrayPattern':
      return node.elements.every(is_declarative_binding);
    case 'AssignmentPattern':
      return (
        is_declarative_binding(node.left) &&
        is_declarative_expression(node.right)
      );
    case 'RestElement':
      return is_declarative_binding(node.argument);
    default:
      return false;
  }
}

function is_commonjs_export(node) {
  const left = node.left;
  if (
    node.type !== 'AssignmentExpression' ||
    node.operator !== '=' ||
    left.type !== 'MemberExpression' ||
    !is_declarative_expression(node.right) ||
    (left.computed && left.property.type !== 'Literal')
  )
    return false;
  return (
    left.object.name === 'exports' ||
    is_module_exports(left) ||
    is_module_exports(left.object)
  );
}

function is_module_exports(node) {
  return (
    node.type === 'MemberExpression' &&
    node.object.name === 'module' &&
    (node.computed ? node.property.value : node.property.name) === 'exports'
  );
}

function is_declarative_statement(node) {
  switch (node.type) {
    case 'ImportDeclaration':
    case 'ExportAllDeclaration':
    case 'FunctionDeclaration':
    case 'ClassDeclaration':
    case 'EmptyStatement':
      return true;
    case 'ExportNamedDeclaration':
      return !node.declaration || is_declarative_statement(node.declaration);
    case 'ExportDefaultDeclaration':
      return (
        is_declarative_statement(node.declaration) ||
        is_declarative_expression(node.declaration)
      );
    case 'VariableDeclaration':
      return node.declarations.every(
        ({ id, init }) =>
          is_declarative_binding(id) &&
          (is_declarative_expression(init) || is_require(init)),
      );
    case 'ExpressionStatement':
      return Boolean(node.directive) || is_commonjs_export(node.expression);
    default:
      return false;
  }
}

function check_class_elements(context, node) {
  const elements = node.body.body;
  if (find_function(node)) return;
  if (!is_declarative_expression(node.superClass))
    context.report({ node: node.superClass, messageId: 'outside' });
  for (const element of elements) {
    if (
      (element.computed &&
        !is_declarative_expression(element.key) &&
        !is_symbol_method(element.key)) ||
      (element.type === 'StaticBlock' && element.body.length > 0) ||
      (element.type === 'PropertyDefinition' &&
        !is_declarative_expression(element.value))
    )
      context.report({ node: element, messageId: 'outside' });
  }
}

function is_entrypoint(node, entrypoint) {
  return (
    entrypoint &&
    node.type === 'ExpressionStatement' &&
    node.expression.type === 'CallExpression' &&
    node.expression.callee.name === entrypoint &&
    node.expression.arguments.every(is_declarative_expression)
  );
}

function create_top_level(context) {
  const entrypoint = context.options[0]?.entrypoint;
  return {
    Program(node) {
      let entry_called = false;
      for (const statement of node.body) {
        if (is_declarative_statement(statement)) continue;
        if (!entry_called && is_entrypoint(statement, entrypoint)) {
          entry_called = true;
          continue;
        }
        context.report({ node: statement, messageId: 'outside' });
      }
    },
    'ClassDeclaration, ClassExpression': (node) =>
      check_class_elements(context, node),
  };
}

function function_content(node) {
  if (
    node.parent.type === 'MethodDefinition' ||
    node.parent.method ||
    node.parent.kind === 'get' ||
    node.parent.kind === 'set'
  )
    return node.parent;
  return node;
}

function check_line_comments(context, seen) {
  const source = context.sourceCode;
  let previous_token;
  for (const comment of source.getAllComments()) {
    previous_token = source.getTokenBefore(comment);
    if (
      !seen.has(comment) &&
      previous_token?.loc.end.line === comment.loc.start.line
    )
      context.report({ loc: comment.loc, messageId: 'inline' });
  }
}

function create_comments(context) {
  const source = context.sourceCode;
  const seen = new Set();
  return {
    [function_selector](node) {
      for (const comment of source.getCommentsInside(function_content(node))) {
        if (!seen.has(comment)) {
          seen.add(comment);
          context.report({ loc: comment.loc, messageId: 'inside' });
        }
      }
    },
    'Program:exit'() {
      check_line_comments(context, seen);
    },
  };
}

const rules = {
  naming: {
    meta: {
      messages: {
        snake: 'Use snake_case for this custom identifier.',
        class: 'Use PascalCase for this class.',
      },
      schema: [
        {
          type: 'object',
          additionalProperties: false,
          properties: {
            external_methods: { type: 'array', items: { type: 'string' } },
          },
        },
      ],
    },
    create: create_naming,
  },
  'function-length': {
    meta: {
      messages: {
        length: 'Limit this function to 40 lines. It contains {{count}}.',
      },
    },
    create: create_length,
  },
  'local-declarations': {
    meta: {
      messages: {
        declaration: 'Declare local variables at the start of the function.',
      },
    },
    create: create_declarations,
  },
  'loop-depth': {
    meta: {
      messages: {
        loops: 'Limit loop nesting to three levels per function.',
      },
    },
    create: create_loops,
  },
  'top-level': {
    meta: {
      messages: {
        outside: 'Put executable logic inside a function or method.',
      },
      schema: [
        {
          type: 'object',
          additionalProperties: false,
          properties: { entrypoint: { type: 'string' } },
        },
      ],
    },
    create: create_top_level,
  },
  comments: {
    meta: {
      messages: {
        inline: 'Remove this trailing comment.',
        inside: 'Move or remove this comment inside a function or method.',
      },
    },
    create: create_comments,
  },
};

export default rules;
