import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // xenaxio (step 151 C): the Rooms package, copied from XenRooms (scripts/sync-rooms.mjs).
  resolve: { alias: { '@xenaxio/rooms-native': path.resolve(__dirname, 'vendor/rooms-native/src/index.ts') } },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
});
