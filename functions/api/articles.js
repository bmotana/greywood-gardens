/** Redirect direct visits to the old API URL to the public homepage. */
export async function onRequest() {
  return Response.redirect('https://greywoodgardens.uk/', 302);
}
