export default {
  '*': 'oxfmt --no-error-on-unmatched-pattern',
  '*.m?[jt]sx?': 'oxlint . --fix',
};
