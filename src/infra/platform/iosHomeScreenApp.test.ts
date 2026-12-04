import { describe, expect, it } from 'vitest';
import { IOS_APP_ATTRIBUTE, markIosHomeScreenApp, type IosAppScope } from './iosHomeScreenApp';

function scopeWith(isStandalone: boolean | undefined): {
  scope: IosAppScope;
  attributes: Map<string, string>;
} {
  const attributes = new Map<string, string>();
  const scope: IosAppScope = {
    navigator: isStandalone === undefined ? {} : { standalone: isStandalone },
    document: {
      documentElement: {
        setAttribute: (name, value) => {
          attributes.set(name, value);
        },
      },
    },
  };
  return { scope, attributes };
}

describe('K-35 iOS home screen app', () => {
  it('marks the document in the app installed on an iPhone or iPad', () => {
    const { scope, attributes } = scopeWith(true);
    markIosHomeScreenApp(scope);
    expect(attributes.get(IOS_APP_ATTRIBUTE)).toBe('');
  });

  it('leaves a Safari tab on iPhone or iPad unmarked', () => {
    const { scope, attributes } = scopeWith(false);
    markIosHomeScreenApp(scope);
    expect(attributes.has(IOS_APP_ATTRIBUTE)).toBe(false);
  });

  it('leaves other browsers unmarked, also when installed (Android, Windows)', () => {
    const { scope, attributes } = scopeWith(undefined);
    markIosHomeScreenApp(scope);
    expect(attributes.size).toBe(0);
  });
});
