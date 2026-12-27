const WEBSITE_URL =
  "https://jaiswal-vaivaahiki.com";

// Escape user-provided values before
// inserting them into HTML.

function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

}

// Hide empty and unspecified values.

function cleanValue(value) {

  const text = String(value ?? "").trim();

  if (
    !text ||
    text.toLowerCase() === "not specified"
  ) {
    return "";
  }

  return text;

}

export default async function (request, context) {

  // Use the existing public backend API.

  const configuredApiUrl =
    Netlify.env.get("PROFILE_API_URL");

  if (!configuredApiUrl) {
    return context.next();
  }

  const API_URL =
    configuredApiUrl.replace(/\/+$/, "");

  const requestUrl =
    new URL(request.url);

  const id =
    requestUrl.pathname
      .split("/")
      .filter(Boolean)
      .pop();

  // Only valid profile numbers or MongoDB IDs.

  if (
    !id ||
    !/^(JV-\d+|[a-f0-9]{24})$/i.test(id)
  ) {
    return context.next();
  }

  // Load the original React HTML page.

  const originalResponse =
    await context.next();

  if (
    !originalResponse.ok ||
    !originalResponse.headers
      .get("content-type")
      ?.includes("text/html")
  ) {
    return originalResponse;
  }

  try {

    const apiResponse = await fetch(

      `${API_URL}/api/biodatas/${encodeURIComponent(id)}`,

      {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5000),
      }

    );

    if (!apiResponse.ok) {
      return originalResponse;
    }

    const result =
      await apiResponse.json();

    const biodata = result.biodata;

    if (!biodata) {
      return originalResponse;
    }

    // Generate preview title.

    const title = [

      cleanValue(biodata.name),

      cleanValue(biodata.education),

    ]
      .filter(Boolean)
      .join(" - ") || "Jaiswal Vaivaahiki";

    // Generate preview description.

    const details = [

      cleanValue(biodata.profileNumber)
        ? `Profile: ${biodata.profileNumber}`
        : "",

      biodata.age
        ? `Age: ${biodata.age} Years`
        : "",

      cleanValue(biodata.height),

      cleanValue(biodata.occupation),

    ]
      .filter(Boolean)
      .join(" | ");

    const description = [
      details,
      "View Profile & Send Biodata",
    ]
      .filter(Boolean)
      .join(" | ");

    // Use the existing public profile photo.

    let photoUrl = "";

    if (biodata.photo) {

      try {

        const imageUrl = new URL(
          biodata.photo,
          `${API_URL}/`
        );

        if (imageUrl.protocol === "https:") {
          photoUrl = imageUrl.href;
        }

      } catch {

        photoUrl = "";

      }

    }

    const profileUrl =
      `${WEBSITE_URL}/p/${encodeURIComponent(
        biodata.profileNumber || biodata._id || id
      )}`;

    // Dynamic Open Graph metadata.

    const metadata = `
      <meta property="og:type" content="website" />

      <meta property="og:site_name"
        content="Jaiswal Vaivaahiki" />

      <meta property="og:title"
        content="${escapeHtml(title)}" />

      <meta property="og:description"
        content="${escapeHtml(description)}" />

      <meta property="og:url"
        content="${escapeHtml(profileUrl)}" />

      ${
        photoUrl
          ? `<meta property="og:image" content="${escapeHtml(photoUrl)}" />
             <meta property="og:image:alt" content="${escapeHtml(biodata.name)}" />`
          : ""
      }

      <meta name="twitter:card"
        content="summary_large_image" />
    `;

    const html =
      await originalResponse.text();

    const updatedHtml = html
      .replace(
        /<title>[\s\S]*?<\/title>/i,
        () => `<title>${escapeHtml(title)} | Jaiswal Vaivaahiki</title>`
      )
      .replace(
        /<\/head>/i,
        () => `${metadata}\n</head>`
      );

    const headers =
      new Headers(originalResponse.headers);

    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");
    headers.delete("last-modified");

    headers.set(
      "content-type",
      "text/html; charset=utf-8"
    );

    headers.set(
      "cache-control",
      "no-store"
    );

    return new Response(updatedHtml, {
      status: originalResponse.status,
      headers,
    });

  } catch (error) {

    console.error(
      "Profile preview error:",
      error
    );

    return originalResponse;

  }

}

// Run only on short biodata profile URLs.

export const config = {
  path: "/p/:id",
};