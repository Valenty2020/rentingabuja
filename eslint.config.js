/* global __dirname */
const { FlatCompat } = require('@eslint/eslintrc');
const prettier = require('eslint-plugin-prettier');
const eslintConfigPrettier = require('eslint-config-prettier');

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

module.exports = [
  ...compat.extends('eslint-config-expo'),
  {
    plugins: {
      prettier: prettier,
    },
    rules: {
      'prettier/prettier': 'error',
      'react-native/no-inline-styles': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  eslintConfigPrettier,
];
