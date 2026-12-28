// Keyword search for the home page. It reads the posts linked from the tiles,
// so a new post is searchable as soon as it has a tile.
(async () => {
  const query = (new URLSearchParams(location.search).get("q") || "").trim();
  if (!query) return;

  document.querySelector(".search input").value = query;
  document.title = `Search: ${query} | Anders Hamburgen`;
  document.getElementById("posts-heading").textContent = "Search Results";
  const status = document.getElementById("search-status");
  status.textContent = "Searching…";

  // Each word must start a word in the post: "boost" finds "boosted".
  const words = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const pattern = (word) => new RegExp(`(?<![\\p{L}\\p{N}])${word}`, "iu");
  const tiles = [...document.querySelectorAll(".tiles > li")];
  let unread = 0;

  const found = await Promise.all(tiles.map(async (tile) => {
    let text = tile.querySelector(".tile-text").textContent;
    try {
      const response = await fetch(tile.querySelector("h3 a").href);
      if (!response.ok) throw new Error(response.status);
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const post = page.querySelector(".post");
      post.querySelectorAll(".placeholder").forEach((box) => box.remove());
      text = post.textContent;
    } catch {
      unread += 1; // Fall back to the words on the tile.
    }
    text = text.replace(/\s+/g, " ");
    const match = words.length > 0 && words.every((word) => pattern(word).test(text));
    tile.hidden = !match;
    if (match) showExcerpt(tile.querySelector(".tile-preview"), text);
    return match;
  }));

  // Show the text around the first match, with every keyword highlighted.
  function showExcerpt(preview, text) {
    const body = text.slice(text.indexOf(preview.textContent.replace(/\s+/g, " ").slice(0, 40)));
    const source = words.some((word) => pattern(word).test(body)) ? body : text;
    const first = Math.min(...words.map((word) => source.search(pattern(word))).filter((at) => at >= 0));
    const start = first < 60 ? 0 : source.indexOf(" ", first - 60) + 1;
    const excerpt = (start ? "… " : "") + source.slice(start, start + 320);
    const all = new RegExp(`(?<![\\p{L}\\p{N}])(${words.join("|")})`, "giu");
    preview.replaceChildren(...excerpt.split(all).map((part, i) => {
      if (i % 2 === 0) return part;
      const mark = document.createElement("mark");
      mark.textContent = part;
      return mark;
    }));
  }

  const count = found.filter(Boolean).length;
  const showAll = document.createElement("a");
  showAll.href = "index.html";
  showAll.textContent = "Show all posts";
  status.replaceChildren(
    `${count} ${count === 1 ? "post matches" : "posts match"} “${query}”. `,
    unread ? "Some posts couldn't be fully searched. " : "",
    showAll,
  );
})();
