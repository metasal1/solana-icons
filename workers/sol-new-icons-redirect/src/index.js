import { shouldRedirect, destinationFor } from "./redirect.js";

export default {
  /**
   * @param {Request} request
   */
  async fetch(request) {
    const url = new URL(request.url);
    if (shouldRedirect(url.pathname)) {
      return Response.redirect(destinationFor(url), 301);
    }
    // Safety net if a broader route is ever attached: do not intercept other paths.
    return fetch(request);
  },
};
