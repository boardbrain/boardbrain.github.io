/** Attribute on `<html>` that `global.css` uses for the installed app on iPhone and iPad. */
export const IOS_APP_ATTRIBUTE = 'data-ios-app';

/** Part of the browser the check reads and marks; a parameter so it can be tested without one. */
export type IosAppScope = {
  /** Only Safari on iPhone and iPad has `standalone`, true in the app on the home screen. */
  readonly navigator: object;
  readonly document: {
    readonly documentElement: { setAttribute(name: string, value: string): void };
  };
};

/**
 * K-35, Architecture 13.1: marks the document when the app runs from the home screen of an iPhone
 * or iPad. Only there the frame is as high as the large viewport (`100lvh`), because the
 * translucent status bar makes the document shorter than the screen. Installed in Brave on
 * Android, the large viewport was higher than the screen after a reload, and the card hand sank
 * below the bottom edge; there the document height stays.
 */
export function markIosHomeScreenApp(scope: IosAppScope = window): void {
  if ('standalone' in scope.navigator && scope.navigator.standalone === true) {
    scope.document.documentElement.setAttribute(IOS_APP_ATTRIBUTE, '');
  }
}
