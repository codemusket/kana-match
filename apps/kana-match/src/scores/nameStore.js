// Remembers the last name entered on the shared board, in this browser only.
const KEY = 'kana-match:name';

export function createNameStore(getStorage = () => window.localStorage) {
  return {
    load() {
      try {
        return getStorage().getItem(KEY) ?? '';
      } catch {
        return '';
      }
    },
    save(name) {
      try {
        getStorage().setItem(KEY, name);
      } catch {
        // Not remembering the name is fine.
      }
    },
  };
}
