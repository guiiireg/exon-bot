import rules from './norminette-rules.mjs';

export default [
  {
    files: ['**/*.{js,cjs,mjs}'],
    linterOptions: {
      noInlineConfig: true,
    },
    plugins: {
      norminette: { rules },
    },
    rules: {
      'norminette/naming': 'error',
      'norminette/function-length': 'error',
      'norminette/local-declarations': 'error',
      'norminette/loop-depth': 'error',
      'norminette/top-level': 'error',
      'norminette/comments': 'error',
    },
  },
  {
    files: ['tools/norminette/norminette-rules.mjs'],
    rules: {
      'norminette/naming': [
        'error',
        {
          external_methods: [
            'ClassDeclaration',
            'ClassExpression',
            'VariableDeclarator',
            'CatchClause',
            'AssignmentExpression',
            'VariableDeclaration',
            'Program',
            'Program:exit',
            'ImportSpecifier, ImportDefaultSpecifier, ImportNamespaceSpecifier',
            'ClassDeclaration, ClassExpression',
          ],
        },
      ],
    },
  },
  {
    files: ['tests/norminette-rules.test.mjs', 'tests/commands.test.mjs'],
    rules: {
      'norminette/top-level': ['error', { entrypoint: 'register_tests' }],
    },
  },
];
