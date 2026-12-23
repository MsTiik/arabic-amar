const blockedStorage: Pick<Storage, "getItem" | "setItem"> = {
  getItem: () => null,
  setItem: () => {},
};

/**
 * This device's localStorage, or an empty stand-in. When cookies are blocked,
 * just reading `window.localStorage` throws, which would take the page down.
 */
export function deviceStorage(): Pick<Storage, "getItem" | "setItem"> {
  try {
    return window.localStorage ?? blockedStorage;
  } catch {
    return blockedStorage;
  }
}
