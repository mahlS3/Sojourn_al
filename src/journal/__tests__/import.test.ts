import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { readExportFiles, readImportFile } from "../import-saves";

const collections = {
  saved_saved_collections: [
    { title: "Collection", string_map_data: { Name: { value: "Japan" }, "Creation Time": { timestamp: 1700000000 } } },
    { title: "kyoto.eats", string_map_data: { Name: { value: "kyoto.eats", href: "https://www.instagram.com/reel/AAA111/" }, "Added Time": { timestamp: 1700000100 } } },
    { title: "tokyo.walks", string_map_data: { Name: { value: "tokyo.walks", href: "https://www.instagram.com/p/BBB222/" } } },
    { title: "Collection", string_map_data: { Name: { value: "Food spots" } } },
    { title: "chef", string_map_data: { Name: { value: "chef", href: "https://www.instagram.com/reels/CCC333/" } } },
  ],
};
const saved = {
  saved_saved_media: [
    { title: "kyoto.eats", string_map_data: { "Saved on": { href: "https://www.instagram.com/reel/AAA111/", timestamp: 1700000100 } } },
    { title: "stayhunan", string_map_data: { "Saved on": { href: "https://www.instagram.com/reel/DDD444/", timestamp: 1700000200 } } },
  ],
};
const tiktok = {
  "Likes and Favorites": {
    "Favorite Videos": {
      FavoriteVideoList: [
        { Date: "2026-11-02 10:00:00", Link: "https://www.tiktokv.com/share/video/7300000000000000001/" },
        { Date: "2026-11-03 10:00:00", Link: "https://www.tiktokv.com/share/video/7300000000000000002/" },
      ],
    },
  },
};

describe("import saved posts", () => {
  it("keeps Instagram collections apart and lists each post once", () => {
    const groups = readExportFiles([
      { name: "your_instagram_activity/saved/saved_collections.json", text: JSON.stringify(collections) },
      { name: "your_instagram_activity/saved/saved_posts.json", text: JSON.stringify(saved) },
    ]);
    const byName = Object.fromEntries(groups.map((g) => [g.name, g.links.map((l) => l.url)]));
    expect(byName.Japan).toEqual(["https://www.instagram.com/reel/AAA111/", "https://www.instagram.com/p/BBB222/"]);
    expect(byName["Food spots"]).toEqual(["https://www.instagram.com/reel/CCC333/"]);
    expect(byName["Saved, not in a collection"]).toEqual(["https://www.instagram.com/reel/DDD444/"]);
    expect(groups.find((g) => g.name === "Japan")?.links[0].who).toBe("kyoto.eats");
  });

  it("reads TikTok favourites out of the zip", async () => {
    const zip = zipSync({
      "user_data_tiktok.json": strToU8(JSON.stringify(tiktok)),
      "media/video.mp4": new Uint8Array(10),
    });
    const files = await readImportFile(new File([zip], "tiktok.zip"));
    expect(files.map((f) => f.name)).toEqual(["user_data_tiktok.json"]);
    const groups = readExportFiles(files);
    expect(groups[0]).toMatchObject({ name: "TikTok favourites", source: "tiktok" });
    expect(groups[0].links).toHaveLength(2);
  });

  it("finds post links in the HTML version too", () => {
    const html = '<a href="https://www.instagram.com/p/EEE555/">post</a><a href="https://www.instagram.com/p/EEE555/">again</a>';
    const groups = readExportFiles([{ name: "saved_posts.html", text: html }]);
    expect(groups[0].links.map((l) => l.url)).toEqual(["https://www.instagram.com/p/EEE555/"]);
  });
});
