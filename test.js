async function extract(srcURL) {
    const text = await (await fetch(srcURL)).text();

    // console.log("text:", text)
    // Node has no DOM parser, so pull out the JSON-LD <script> blocks with a regex
    const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    console.log(text.slice(text.indexOf("<script")))
    const objects = [];
    for (const match of text.matchAll(re)) {
        try {
            const parsed = JSON.parse(match[1]);
            // JSON-LD can be a single object, an array, or wrap items in @graph
            const items = Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed];
            objects.push(...items);
        } catch (e) {
            console.log("error parsing")
            // skip malformed blocks
        }
    }

    console.log(objects.length, "objects found")

    const audioObject = objects.find(o => o?.['@type'] == "AudioObject");
    let url = audioObject?.contentUrl || "";
    url = url.split("?")[0];
    console.log("AUDIO: ", url);
    return url;
}


extract("https://pixabay.com/sound-effects/film-special-effects-052075-steel-80221/").then((e) => {
    console.log("done")
})
// https://pixabay.com/sound-effects/musical-gong-boom-644160/");
