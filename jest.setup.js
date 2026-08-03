/* eslint-disable no-undef */
// React Native Testing Library v13 registers its jest matchers on import, so
// there is nothing to extend here.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// React Navigation reads the safe-area contexts directly, so use the library's
// own mock rather than a hand-rolled stub that only covers the hooks.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

// Keep test output readable: RN logs a warning for animation frames we
// intentionally do not await.
const originalWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('useNativeDriver')) return;
  originalWarn(...args);
};
