import { affiliateDestination } from "./affiliates";

const canonicalHostname = "vandenboom.icu";

export const onRequest: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();
  const affiliateUrl = affiliateDestination(url.pathname);

  if (affiliateUrl) {
    return Response.redirect(affiliateUrl, 302);
  }

  if (hostname === "www.vandenboom.icu") {
    url.protocol = "https:";
    url.hostname = canonicalHostname;
    url.port = "";

    return Response.redirect(url, 301);
  }

  return context.next();
};
