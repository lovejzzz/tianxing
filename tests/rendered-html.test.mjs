import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  }, { waitUntil() {}, passThroughOnException() {} });
}

test("renders the finished portfolio home", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Folio/);
  assert.match(html, /Slotronome/);
  assert.match(html, /Welcome to my heart\. Have fun\./);
  assert.match(html, /<h1[^>]*class="heart-copy"/);
  assert.match(html, /water-drops\.webp/);
  assert.match(html, /work-icons\/thumbs\/folio\.webp/);
  const iconOrder = [...html.matchAll(/work-icons\/thumbs\/([a-z0-9-]+)\.webp/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(iconOrder)].slice(0, 4), ["folio", "surge-method", "here-we-go-film-studio", "otto-was-right"], "Here We Go sits third and Otto fourth on the home screen");
  assert.doesNotMatch(html, /work-icons\/thumbs\/quicky-resume\.webp|href="\/projects\/quicky-resume"/, "Quicky is hidden from the iPhone");
  assert.match(html, /class="release-badge is-single" aria-label="New Version!"[^>]*>(?:(?!<\/span>).)*New Version!/);
  for (const [slug, text] of [["surge-method", "New Version!"], ["here-we-go-film-studio", "New Film!"], ["texas-jack", "New Version!"]]) {
    assert.match(html, new RegExp(`href="/projects/${slug}"[\\s\\S]{0,600}class="release-badge is-single" aria-label="${text}"`), `${slug} carries "${text}"`);
  }
  assert.match(html, /Welcome to my heart\.<\/span><span[^>]*>Have fun\./);
  assert.match(html, /— Tian Xing/);
  const introGuard = html.indexOf("html.phone-intro-pending{background:#020305!important}");
  const phoneMarkup = html.indexOf('class="phone-product"');
  assert.ok(introGuard >= 0 && phoneMarkup > introGuard, "the pre-paint dark-field guard must arrive before the phone markup");
  assert.match(html, /<html[^>]*class="phone-intro-pending"[^>]*data-phone-intro="pending"/);
  assert.match(html, /html\.phone-intro-pending::before\{content:'';position:fixed;z-index:2147483647;inset:0;background:#020305\}/);
  assert.match(html, /html\.phone-intro-pending body\{visibility:hidden!important\}/);
  assert.doesNotMatch(html, /dataset\.phoneIntro = 'pending'/);
  assert.doesNotMatch(html, /classList\.add\('phone-intro-pending'\)/);
  assert.match(html, /if \(!isHome \|\| !desktopIntro\)/);
  assert.match(html, /window\.location\.pathname/);
  assert.doesNotMatch(html, /tian-phone-intro-played/);
  assert.doesNotMatch(html, /Portfolio · Edition 01|Selected work|2024—2026|Tian Xing delivers|Designed &amp; built by Tian Xing|New York/i);
  assert.doesNotMatch(html, /Choose an icon to open a project|Nine things I care about|makes things|systems thinking and play/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/);
});

test("publishes a finished about page", async () => {
  const response = await render("/about");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /I make ideas real\./);
  assert.match(html, /Visual artist · filmmaker · builder/i);
  assert.match(html, /xingpicture@gmail\.com/);
  assert.match(html, /github\.com\/lovejzzz/);
  assert.doesNotMatch(html, /Coming Soon|story is still being written/i);
});

test("publishes crawler and install metadata", async () => {
  const robotsResponse = await render("/robots.txt");
  assert.equal(robotsResponse.status, 200);
  assert.match(await robotsResponse.text(), /Sitemap: https:\/\/tian\.fun\/sitemap\.xml/);

  const sitemapResponse = await render("/sitemap.xml");
  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  assert.match(sitemap, /https:\/\/tian\.fun\/projects\/folio\//);
  assert.match(sitemap, /https:\/\/tian\.fun\/projects\/here-we-go-film-studio\//);

  const manifestResponse = await render("/manifest.webmanifest");
  assert.equal(manifestResponse.status, 200);
  assert.match(await manifestResponse.text(), /Tian Xing — Selected Work/);
});

test("renders a project detail route", async () => {
  const response = await render("/projects/surge-method");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /More reps\. Less burnout\./);
  assert.match(html, /View on the App Store/);
  assert.match(html, /class="store-button"[\s\S]{0,500}class="app-icon icon-surge-method/);
  assert.doesNotMatch(html, /VIEW PROJECT/);
  assert.doesNotMatch(html, /app-icon-large/);
  assert.match(html, /class="project-hero-visual project-hero-contain"/);
  assert.match(html, /surge-groove-day\.webp/);
  assert.match(html, /property="og:image" content="https:\/\/tian\.fun\/media\/surge\/surge-groove-day\.png"/);
  assert.doesNotMatch(html, /main-hi\.(png|webp)/, "the 1.0 screenshots are retired");
  assert.match(html, /class="release-chip" href="#versions-surge-method"[\s\S]{0,120}1\.5/);
  assert.match(html, /A wave, a climb, a groove/);
  assert.match(html, /FEATURED FILM[\s\S]{0,300}The wave, in motion[\s\S]{0,200}Introducing Surge Method · 0:33/);
  assert.match(html, /youtube-nocookie\.com\/embed\/5CNQjKtFJy0/);
  assert.match(html, /surge-film-poster\.webp/);
  assert.match(html, /surge-holds-setup\.png/);
  assert.match(html, /surge-groove-setup\.png/);
  assert.match(html, /surge-fire\.png/, "the former hero stays in the gallery");
  assert.doesNotMatch(html, /two ways to train|two methods|1\.5\.1/i);
  assert.match(html, /Behind the work/);
  assert.match(html, /Designed, built, and shipped solo/);
  assert.match(html, /On the App Store, at version 1\.5/);
});

test("renders Surge's version history from 1.0 to 1.5, oldest first", async () => {
  const response = await render("/projects/surge-method");
  const html = await response.text();
  assert.match(html, /id="versions-surge-method"/);
  assert.match(html, /From a wave to a whole day/);
  const versions = [...html.matchAll(/<h3><span>v<\/span>(1\.\d)<\/h3>/g)].map((match) => match[1]);
  assert.deepEqual(versions, ["1.0", "1.1", "1.2", "1.3", "1.4", "1.5"]);
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1, "only the shipping version is current");
  assert.match(html, /aria-current="step"[\s\S]{0,400}1\.5/);
  assert.ok(html.indexOf("What it does") < html.indexOf("VERSION HISTORY"), "the timeline follows the features");
  assert.ok(html.indexOf("VERSION HISTORY") < html.indexOf("CASE STUDY"), "the timeline leads into the case study");
});

test("presents Folio with its film and EduTool as the first generation", async () => {
  const response = await render("/projects/folio");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Describe a course\. Folio writes all of it\./);
  assert.match(html, /folio-map\.png/);
  assert.match(html, /youtube-nocookie\.com\/embed\/nvdMP4tHG0I/);
  assert.match(html, /Watch on YouTube/);
  assert.match(html, /Checked, then yours/);
  assert.match(html, /Key decisions/);
  assert.match(html, /What I built/);
  assert.match(html, /Live at folio\.university/);
  assert.match(html, /THE FIRST GENERATION/);
  assert.match(html, /class="project-hero-link" href="https:\/\/folio\.university"/);
  assert.equal((html.match(/class="media-image-link" href="https:\/\/folio\.university"/g) ?? []).length, 4);
  // folio.university sends frame-ancestors 'none', so an embed would only show an error.
  assert.doesNotMatch(html, /live-demo-embed/);
  assert.match(html, /EduTool\.dev/);
  assert.match(html, /class="predecessor-still" href="https:\/\/edutool\.dev"/);
  assert.match(html, /Visit EduTool\.dev ↗/);
  assert.match(html, /edutool-generation\.webp/);
  assert.match(html, /property="og:image" content="https:\/\/tian\.fun\/media\/projects\/folio-home\.png"/);
});

test("embeds playable projects and full-resolution screenshots", async () => {
  const response = await render("/projects/bebop-puzzle");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Play Bebop Puzzle here/);
  assert.match(html, /https:\/\/beboppuzzle\.com/);
  assert.match(html, /youtube-nocookie\.com\/embed\/uRz4HQILA_c/);
  assert.match(html, /bebop-live\.png/);
  assert.match(html, /class="project-hero-visual/);
  assert.match(html, /Limits &amp; misses/);
  assert.match(html, /80 levels/);
  assert.match(html, /Live at beboppuzzle\.com/);
  assert.ok(
    html.indexOf("youtube-nocookie.com/embed/uRz4HQILA_c") < html.indexOf("LIVE DEMO"),
    "the project video should introduce Bebop Puzzle before the playable embed",
  );
  assert.ok(
    html.indexOf("What it does") < html.indexOf("CASE STUDY"),
    "the visual project story should appear before the long-form case study",
  );
  assert.equal((html.match(/bebop-live\.png/g) ?? []).length >= 1, true);
  assert.equal((html.match(/FULL RESOLUTION/g) ?? []).length, 0, "the hero screenshot should not repeat in the gallery");
});

test("reserves flagship case-study evidence for the three lead projects", async () => {
  const flagshipPaths = ["/projects/folio", "/projects/surge-method", "/projects/bebop-puzzle"];
  for (const path of flagshipPaths) {
    const response = await render(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /CASE STUDY/);
    assert.match(html, /The problem/);
    assert.match(html, /Exact role/);
    assert.match(html, />Team</);
    assert.match(html, />Results</);
  }

  const nonFlagship = await render("/projects/quicky-resume");
  assert.equal(nonFlagship.status, 200);
  assert.doesNotMatch(await nonFlagship.text(), /CASE STUDY/);
});

test("opens Otto Was Right on its preview film, with every release kept in full, newest first", async () => {
  const response = await render("/projects/otto-was-right");
  assert.equal(response.status, 200);
  const html = await response.text();
  // The preview film opens the page; there is no separate hero.
  assert.doesNotMatch(html, /class="project-hero/);
  assert.equal((html.match(/>APP PREVIEW</g) ?? []).length, 0, "no eyebrow repeating the format line");
  assert.ok(html.indexOf('class="project-release project-release-portrait"') < html.indexOf('class="project-overview"'), "the film comes first");
  assert.match(html, /<h1 id="release-otto-was-right">Otto Was Right<span class="title-badge is-single" role="note" aria-label="New Version!">/, "the release badge sits on the film title");
  assert.match(html, /id="whats-new-otto-was-right"/);
  assert.match(html, /WHAT’S NEW(?:<!-- -->)? <span>1\.5/);
  assert.match(html, /class="update-headliners is-single"/, "one headline gets the wide card");
  assert.match(html, /<\/span>Loading Bay<\/h3>/);
  assert.match(html, /Not sold\. Given once to everyone who opens the game on 4 February 2027 or later\./, "Going home is given, never priced");
  assert.equal((html.match(/alt="Poster for /g) ?? []).length, 35 + 7 + 7 + 13 + 9, "every release keeps its shelf of posters (1.5, 1.4, 1.3, 1.2, 1.1)");
  for (const version of ["1.5", "1.4", "1.3", "1.2", "1.1"]) assert.match(html, new RegExp(`<h3>Also in <!-- -->${version.replace(".", "\\.")}</h3>`), `${version} keeps its smaller changes`);
  assert.match(html, /One Shot now opens at 36 stars\./, "1.1's smaller changes are still there");
  assert.match(html, /Christmas Gifts is not sold/, "the Christmas set is given, never priced");
  assert.match(html, /Undo brings him back to the start even when no tile has been laid\./);
  // 1.4, 1.3, 1.2 and 1.1 follow beneath 1.5, newest first.
  assert.match(html, /EARLIER(?:<!-- -->)? <span>1\.4/);
  assert.match(html, /EARLIER(?:<!-- -->)? <span>1\.3/);
  assert.match(html, /EARLIER(?:<!-- -->)? <span>1\.2/);
  assert.match(html, /EARLIER(?:<!-- -->)? <span>1\.1/);
  assert.match(html, /\/media\/otto\/v1\.1\/night2\.webp/);
  const order = ["</span>Loading Bay</h3>", "</span>Glass Town</h3>", "</span>Rival</h3>", "</span>Tin Pallet</h3>", "</span>Night Two</h3>"].map((needle) => html.indexOf(needle));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), "the newest version comes first");
  assert.match(html, /class="app-store-badge" href="https:\/\/apps\.apple\.com\/us\/app\/otto-was-right\/id6819539423"[^>]*><img src="\/art\/app-store-badge\.svg" alt="Download on the App Store"/, "the store link is Apple's badge");
  assert.doesNotMatch(html, /Coming to the App Store|Available In/);
  assert.match(html, /class="project-release project-release-portrait"/);
  assert.match(html, /class="yt-facade film-facade" data-src="\/media\/otto\/otto-preview\.mp4"[^>]*aria-label="Play preview:/, "the preview opens behind one large play button");
  assert.match(html, /class="yt-facade-play"/);
  assert.match(html, /Straight, right, never left/);
  assert.match(html, /otto-delivery-note\.png/);
  assert.match(html, /Released on the App Store on October 29, 2026\./);
});

test("keeps hidden projects reachable but out of the sitemap and the Up next chain", async () => {
  const sitemap = await (await render("/sitemap.xml")).text();
  assert.match(sitemap, /projects\/otto-was-right\//);
  assert.doesNotMatch(sitemap, /quicky-resume/);
  const bebop = await (await render("/projects/bebop-puzzle")).text();
  assert.doesNotMatch(bebop, /class="next-project"[\s\S]*href="\/projects\/quicky-resume"/);
  assert.match(bebop, /class="next-project"[\s\S]{0,200}href="\/projects\/5279-emulsion"/);
});

test("shows the 5279 research without the retired motion video", async () => {
  const html = await (await render("/projects/5279-emulsion")).text();
  assert.match(html, /5279-projection-hi\.webp/);
  assert.doesNotMatch(html, /5279-motion\.mp4|<video/);
});

test("features Sunset on the Here We Go Film Studio page", async () => {
  const response = await render("/projects/here-we-go-film-studio");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /FEATURED FILM/);
  assert.match(html, />Sunset</);
  assert.match(html, /For Rest · Short film/);
  assert.match(html, /youtube-nocookie\.com\/embed\/XMCr7upIROA/);
  assert.match(html, /youtube\.com\/watch\?v=XMCr7upIROA/);
  assert.match(html, /here-we-go-sunset-hero\.jpg/);
  assert.match(html, /channel-live\.png/);
  assert.match(html, /The channel\. A public film lab\./);
  assert.match(html, /class="media-image-link" href="https:\/\/www\.youtube\.com\/@HereWeGoFilmStudio"[^>]*aria-label="Open the channel:/, "the channel screenshot opens the channel, not the image");
  assert.match(html, /Open the channel ↗/);
  assert.doesNotMatch(html, /Reference Image|Seedance 2\.5|509K8N368mg/);
  assert.ok(html.indexOf("Sunset") < html.indexOf("What it does"));
});

test("presents the rebuilt Texas Jack: shared board, Saloon Ladder, both tables", async () => {
  const response = await render("/projects/texas-jack");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Blackjack’s race to 21, on a Hold’em board\./);
  assert.match(html, /<h1>Texas Jack<span class="title-badge is-single" role="note" aria-label="New Version!">/);
  assert.match(html, /Every card counts twice/);
  assert.match(html, /THE SALOON LADDER/);
  const rivals = [...html.matchAll(/<h3>(Mara|Vex|Sol)<span>/g)].map((match) => match[1]);
  assert.deepEqual(rivals, ["Mara", "Vex", "Sol"], "the three dealers, in ladder order");
  assert.match(html, /tj-rival-mara\.webp/);
  assert.match(html, /Take a seat here/);
  assert.match(html, /tj-four-seat\.png/);
  assert.match(html, /tj-verdict\.webp/);
  assert.doesNotMatch(html, /texas-jack-duel-live|Pressure matters/, "the pre-remake screens and copy are gone");
  assert.ok(html.indexOf("THE SALOON LADDER") < html.indexOf("LIVE DEMO"), "meet the dealers before taking a seat");
});

test("keeps the iPhone interactive and time-aware", async () => {
  const source = await readFile(new URL("../app/components/PhoneExperience.tsx", import.meta.url), "utf8");
  const weatherEngineSource = await readFile(new URL("../app/components/WeatherCinemaEngine.tsx", import.meta.url), "utf8");
  const weatherVideoSource = await readFile(new URL("../app/components/WeatherCinemaVideo.tsx", import.meta.url), "utf8");
  const weatherCinemaDataSource = await readFile(new URL("../app/data/weatherCinema.ts", import.meta.url), "utf8");
  const phone3dSource = await readFile(new URL("../app/components/Phone3DIntro.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const photoManifest = await readFile(new URL("../app/photoManifest.ts", import.meta.url), "utf8");
  const projectSource = await readFile(new URL("../app/projects.ts", import.meta.url), "utf8");
  const soundSource = await readFile(new URL("../app/sound.ts", import.meta.url), "utf8");
  assert.match(source, /toLocaleTimeString/);
  assert.match(source, /Go to iPhone Home screen/);
  assert.match(source, /matchMedia\("\(max-width: 560px\)"\)/);
  assert.match(source, /className="mobile-home-nav"/);
  assert.match(source, /label: "Fun"/);
  assert.match(source, /media\/about\/tian-xing\.jpg/);
  assert.match(source, /navigator\.mediaDevices\.getUserMedia/);
  assert.match(source, /xingpicture@gmail\.com/);
  assert.match(source, /xing_tian_lifeitself/);
  assert.match(source, /Happiness comes from\\nsolving problems\.\\n\\n— Mark Manson/);
  assert.match(styles, /\.notes-app\.notes-studio::before\{display:none\}/);
  assert.doesNotMatch(source, /\| "maps"|MapsApp/);
  assert.equal((photoManifest.match(/media\/photos\/all\//g) ?? []).length, 28);
  const photoPaths = [...photoManifest.matchAll(/"src": "(\/media\/photos\/all\/[^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(photoPaths).size, photoPaths.length);
  assert.match(source, /Delete Photo/);
  assert.match(source, /onDeleteCapture/);
  assert.match(source, /PHOTO_HIDDEN_KEY/);
  assert.match(source, /setPointerCapture/);
  assert.match(source, /Delete Photo\?/);
  assert.match(source, /Recently Deleted/);
  assert.match(source, /role="alertdialog"/);
  assert.match(source, /permanently removed from this device/);
  assert.match(source, /scrollIntoView/);
  assert.match(source, /event\.key === "ArrowLeft"/);
  assert.match(source, /script\.google\.com\/macros\/s\/AKfycby/);
  assert.match(source, /MESSAGE_DRAFT_KEY/);
  assert.match(source, /MESSAGE_THREAD_KEY/);
  assert.match(source, /Hi, I’m Tian\. Nice to meet you\./);
  assert.match(source, /placeholder="Message"/);
  assert.match(source, /Message sent\./);
  assert.match(source, /Try Again/);
  assert.doesNotMatch(source, /HEART EXCHANGE|message-capsule-app|Turn the dial/);
  assert.doesNotMatch(styles, /message-secret-door|machine-secret-reveal|capsule-machine/);
  assert.match(source, /enterKeyHint="send"/);
  assert.doesNotMatch(source, /Delivered ✓/);
  assert.match(source, /Photo Booth effects/);
  assert.match(source, /photo-viewer/);
  assert.match(source, /WeatherCinemaVideo/);
  assert.match(weatherVideoSource, /WeatherCinemaEngine/);
  assert.match(weatherVideoSource, /CROSSFADE_MS/);
  assert.match(weatherVideoSource, /weather-cinema-video-layer/);
  assert.match(weatherVideoSource, /visibilitychange/);
  assert.match(weatherVideoSource, /HAVE_CURRENT_DATA/);
  assert.match(weatherVideoSource, /onUnavailable/);
  assert.match(weatherVideoSource, /data-weather-renderer="procedural"/);
  assert.match(weatherVideoSource, /data-weather-fallback=\{asset \? \(videoUnavailable \? "video-error" : "curated-video-pending"\) : "global-city"\}/);
  assert.match(weatherVideoSource, /<WeatherCinemaEngine code=\{code\} isDay=\{isDay\} place=\{place\}/);
  assert.doesNotMatch(weatherVideoSource, /weather-cinema-fallback[\s\S]{0,520}<img src=\{asset\?\.poster\}/);
  assert.match(weatherVideoSource, /data-weather-renderer="cinematic-video"/);
  assert.match(weatherCinemaDataSource, /if \(!city\) return null/);
  assert.match(weatherCinemaDataSource, /names\.includes\(normalized\)/);
  assert.match(weatherEngineSource, /cityLandmark/);
  assert.match(weatherEngineSource, /sceneLighting/);
  assert.match(weatherEngineSource, /prepareApertureMask/);
  assert.match(weatherEngineSource, /drawInteriorLightField/);
  assert.match(weatherEngineSource, /kind === "cloud"/);
  assert.match(weatherEngineSource, /directStrength/);
  assert.match(weatherEngineSource, /ambientStrength/);
  assert.match(weatherEngineSource, /roomShade/);
  assert.match(weatherEngineSource, /roomCanvas/);
  assert.match(weatherEngineSource, /globalCompositeOperation = "source-atop"/);
  assert.match(weatherEngineSource, /drawGlassResponse/);
  assert.match(weatherEngineSource, /drawWindowRain/);
  assert.match(weatherEngineSource, /drawRainField/);
  assert.match(weatherEngineSource, /stickSlip/);
  assert.match(weatherEngineSource, /sceneContext\.drawImage/);
  assert.match(weatherEngineSource, /lighting\.sourceColor/);
  assert.match(weatherEngineSource, /trickleRate/);
  assert.match(weatherEngineSource, /drawUnifiedGrade/);
  assert.doesNotMatch(weatherEngineSource, /drawInteriorLightResponse/);
  assert.match(weatherEngineSource, /drawWeather/);
  assert.match(weatherEngineSource, /requestAnimationFrame/);
  assert.match(weatherEngineSource, /roomAssetForProfile/);
  assert.match(weatherEngineSource, /skylinePresetForPlace/);
  assert.match(weatherEngineSource, /drawSkylinePlate/);
  assert.doesNotMatch(weatherEngineSource, /plateY - 17/);
  assert.match(weatherEngineSource, /measureAlphaBounds/);
  assert.match(weatherEngineSource, /skylineBoundsCache/);
  assert.match(weatherEngineSource, /512 \/ Math\.max\(width, height\)/);
  assert.match(weatherEngineSource, /pixels\[\(y \* sampleWidth \+ x\) \* 4 \+ 3\]/);
  assert.match(weatherEngineSource, /source\.x, source\.y, source\.width, source\.height/);
  assert.match(weatherEngineSource, /drawWorldSurface/);
  assert.match(weatherEngineSource, /drawAtmosphereBands/);
  assert.doesNotMatch(weatherEngineSource, /function drawCloud/);
  assert.match(weatherEngineSource, /smoothstep\(0, 1, clamp\(flashRaw\)\)/);
  assert.doesNotMatch(source, /--weather-rx|--weather-ry/);
  assert.doesNotMatch(weatherEngineSource, /tiltRef|liveTilt|tiltX/);
  assert.doesNotMatch(styles, /weather-picker-open>\.weather-engine-stage\{[^}]*transform:/);
  assert.match(styles, /weather-cinema-canvas/);
  assert.match(styles, /weather-engine-stage/);
  assert.match(source, /Cinematic Cities/);
  assert.match(source, /Ten windows/);
  assert.match(source, /weather-featured-grid/);
  for (const city of ["New York", "Los Angeles", "San Francisco", "Chicago", "Toronto", "Mexico City", "Rio de Janeiro", "London", "Paris", "Rome"]) assert.match(weatherCinemaDataSource, new RegExp(city));
  await Promise.all([
    "studio",
    "hotel",
    "observatory",
  ].map((room) => access(new URL(`../public/media/weather/engine/room-${room}-v1.webp`, import.meta.url))));
  await Promise.all([
    "metropolis",
    "heritage",
    "waterfront",
  ].map((skyline) => access(new URL(`../public/media/weather/engine/skyline/${skyline}-v2.webp`, import.meta.url))));
  assert.match(source, /geocoding-api\.open-meteo\.com/);
  assert.match(source, /weather-city-chip/);
  assert.match(source, /Finding the sky…/);
  assert.match(source, /WEATHER_CACHE_KEY/);
  assert.match(source, /precipitation_probability/);
  assert.doesNotMatch(source, /7-DAY FORECAST|SUNRISE & SUNSET|Switch to degrees/);
  // The egg timer: wind it, let go, and it keeps counting outside the app.
  const eggSource = await readFile(new URL("../app/components/EggTimer.tsx", import.meta.url), "utf8");
  const eggStage = await readFile(new URL("../app/components/eggStage.ts", import.meta.url), "utf8");
  const eggStore = await readFile(new URL("../app/eggTimer.ts", import.meta.url), "utf8");
  const eggStyles = await readFile(new URL("../app/egg-timer.css", import.meta.url), "utf8");
  await access(new URL("../public/media/dragon/dragon.bin", import.meta.url));
  assert.match(source, /<EggTimer base=\{base\} \/>/);
  assert.match(source, /egg-badge/);
  assert.match(eggSource, /"slider"/);
  assert.match(eggSource, /has hatched/);
  assert.match(eggSource, /prefers-reduced-motion/);
  assert.match(eggSource, /import\("\.\/eggStage"\)/);
  assert.match(eggStage, /forceContextLoss/);
  assert.match(eggStore, /tian-iphone-dragon-codex-v1/);
  assert.match(eggStore, /endsAt/);
  assert.match(eggStore, /playSound\("chime"\)/);
  assert.match(eggStyles, /overflow:clip/);
  assert.match(eggStyles, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(source + styles, /dragon-codex|stone-dial|RITUAL POWER/);
  // Every cue is synthesized in one shared engine, so the phone has a single
  // voice and a single switch that silences it.
  assert.match(soundSource, /AudioContext/);
  assert.match(soundSource, /export function playSound/);
  assert.match(soundSource, /export function toggleRinger/);
  assert.match(soundSource, /tian-iphone-ringer/);
  assert.doesNotMatch(soundSource, /\.mp3|\.wav|\.m4a|\.aac|decodeAudioData/);
  assert.doesNotMatch(source, /new AudioContextClass|createOscillator/);
  assert.match(source, /playSound\("shutter"\)/);
  assert.match(source, /playSound\("send"\)/);
  assert.match(source, /function playKeyboardTick/);
  assert.match(source, /status-ringer/);
  assert.match(source, /ringer-hud/);
  assert.match(styles, /\.ringer-switch\.is-silent/);
  assert.match(styles, /@keyframes ringer-hud-card/);
  assert.match(styles, /fun-portal-open/);
  assert.match(source, /fun-icon-shell/);
  assert.match(source, /function FunShelf/);
  assert.match(source, /projects\.slice\(0, 9\)\.map/);
  assert.match(source, /--launch-scale-x/);
  assert.match(source, /--launch-width/);
  assert.match(source, /data-app-id=\{app\.id\}/);
  assert.match(source, /shouldReturnToFunIcon/);
  assert.match(source, /className="phone-product"/);
  assert.match(source, /className="status-time"/);
  assert.match(source, /className="phone-back"/);
  assert.match(source, /<Phone3DIntro productRef=\{phoneProductRef\} \/>/);
  assert.match(source, /ref=\{phoneProductRef\}/);
  assert.match(phone3dSource, /zero-depth rounded glass face/i);
  // The band is swept with its own normals and tangents: a brushed wall with a
  // polished cut edge on both sides, and no faces toward the display aperture.
  assert.match(phone3dSource, /function bandGeometry\(profile: ProfilePoint\[\]\)/);
  assert.match(phone3dSource, /bandGeometry\(BAND_WALL\), steel\)/);
  assert.match(phone3dSource, /bandGeometry\(BAND_EDGE\), cutSteel\)/);
  assert.match(phone3dSource, /setAttribute\("tangent"/);
  assert.match(phone3dSource, /function createWornSteelTextures/);
  assert.match(phone3dSource, /function machinedButtonGeometry/);
  assert.match(phone3dSource, /new THREE\.LatheGeometry/);
  assert.match(phone3dSource, /homeButtonGroup\.position\.z = -0\.0065 \* homeButtonDepth/);
  assert.doesNotMatch(phone3dSource, /const pressedScale/);
  assert.match(phone3dSource, /const homeSeamMaterial = new THREE\.MeshBasicMaterial/);
  assert.match(phone3dSource, /const homeCapMaterial = new THREE\.MeshBasicMaterial/);
  assert.match(phone3dSource, /const homeGlyphMaterial = new THREE\.MeshBasicMaterial/);
  assert.doesNotMatch(phone3dSource, /homeCapMaterial\.(?:roughness|clearcoatRoughness|envMapIntensity)\s*=/);
  assert.doesNotMatch(phone3dSource, /homeGlyphMaterial\.(?:roughness|color)\s*=/);
  assert.doesNotMatch(phone3dSource, /const glyphMetal/);
  assert.match(styles, /translateY\(\.45px\) scale\(\.996\)/);
  assert.match(soundSource, /hiss\(\{ from: 1350, to: 620/);
  assert.match(phone3dSource, /toneMappingExposure = 0\.86/);
  assert.doesNotMatch(phone3dSource, /const polishedSteel/);
  assert.doesNotMatch(phone3dSource, /frontChamfer|rearChamfer/);
  assert.doesNotMatch(phone3dSource, /clearcoat: 0\.32/);
  assert.doesNotMatch(phone3dSource, /displayGasket|gasketGeometry|linerGeometry/);
  // The rotating model and the resting phone now share the live DOM screen.
  // This removes the old canvas-texture crossfade (and its one-frame wallpaper/icon jump).
  assert.doesNotMatch(phone3dSource, /createIntroScreenTexture/);
  assert.doesNotMatch(phone3dSource, /introDisplayMaterial/);
  assert.doesNotMatch(phone3dSource, /domHandoff/);
  assert.match(phone3dSource, /product\.style\.visibility = "visible"/);
  // The DOM screen is rasterized before the turn and switches on in the same
  // frame the WebGL rear glass is culled, so nothing new paints mid-turn.
  assert.match(phone3dSource, /rearGroup\.visible = !facingFront/);
  assert.match(phone3dSource, /domScreen\.style\.opacity = facingFront \? "" : "0\.001"/);
  // The shadow is a still layer behind the phone, not a filter that is blurred
  // again on every frame of an animation on the display.
  assert.match(styles, /\.phone-3d-ready \.phone-product \{ filter:none; \}/);
  assert.match(styles, /\.phone-3d-complete \.phone-product::before \{ opacity:1;/);
  // Opening and closing stay on the compositor: only transform and opacity.
  for (const name of ["ios-app-open", "ios-app-close", "fun-body-shared-open", "fun-body-shared-close", "mobile-phone-arrival"]) {
    const block = styles.match(new RegExp(`@keyframes ${name} ?\\{[\\s\\S]*?\\}\\s*\\}`))?.[0] ?? "";
    assert.match(block, /transform/, name);
    assert.doesNotMatch(block, /border-radius|filter|width|height|padding/, name);
  }
  // Smooth scrolling is for links within a page; between pages it made the
  // next project rush up from its foot.
  assert.doesNotMatch(styles, /html ?\{ ?scroll-behavior: ?smooth/);
  assert.match(styles, /html:has\(:target\) \{ scroll-behavior: smooth; \}/);
  assert.match(phone3dSource, /new THREE\.ShapeGeometry\(faceShape/);
  assert.match(phone3dSource, /faceShape\.holes/);
  assert.match(phone3dSource, /SCREEN_COMPOSITE_Z = GLASS_Z \+ 0\.004/);
  assert.match(phone3dSource, /new THREE\.MeshBasicMaterial\(\{ color: 0x010203 \}\)/);
  assert.match(phone3dSource, /const backSubstrate = new THREE\.MeshBasicMaterial/);
  assert.match(phone3dSource, /const backCoverGlass = new THREE\.MeshPhysicalMaterial/);
  assert.match(phone3dSource, /ior: 1\.52/);
  assert.match(phone3dSource, /FUJI_CASE_ART/);
  assert.match(phone3dSource, /const frostedCaseMaterial = new THREE\.MeshPhysicalMaterial/);
  assert.match(phone3dSource, /function traceRoundedRectAt/);
  assert.match(phone3dSource, /const cameraCutout = traceRoundedRectAt/);
  assert.match(phone3dSource, /const rearCameraBezel = new THREE\.MeshPhysicalMaterial/);
  assert.match(phone3dSource, /new THREE\.TorusGeometry\(0\.126, 0\.018/);
  assert.doesNotMatch(phone3dSource, /cameraCutout\.absellipse/);
  assert.match(phone3dSource, /let caseTextureReady = !showFujiCase/);
  assert.match(phone3dSource, /if \(!modelActive \|\| introStarted \|\| !caseTextureReady\) return/);
  assert.match(phone3dSource, /startedAt = performance\.now\(\)/);
  assert.match(phone3dSource, /revealFrame = window\.requestAnimationFrame\(\(\) => \{[\s\S]*?renderer\.render\(scene, camera\);[\s\S]*?document\.documentElement\.classList\.remove\("phone-intro-pending"\)/);
  assert.match(phone3dSource, /window\.cancelAnimationFrame\(revealFrame\)/);
  assert.match(phone3dSource, /\/media\/cases\/red-fuji-case\.jpg/);
  assert.doesNotMatch(phone3dSource, /file\.nbfox\.com/);
  assert.match(phone3dSource, /product\.style\.transform/);
  assert.match(phone3dSource, /introRequestedForDocument/);
  assert.match(phone3dSource, /delete document\.documentElement\.dataset\.phoneIntro/);
  assert.doesNotMatch(phone3dSource, /sessionStorage/);
  assert.doesNotMatch(phone3dSource, /host\.style\.visibility = "hidden"/);
  assert.match(source, /folder-portal-body/);
  assert.match(source, /--launch-body-scale-y/);
  assert.match(styles, /fun-body-shared-close/);
  assert.match(styles, /fun-chrome-stay-close/);
  assert.match(styles, /\.fun-icon-shell\{[\s\S]*?inset:auto;[\s\S]*?left:var\(--launch-x\);[\s\S]*?top:var\(--launch-y\)/);
  assert.doesNotMatch(source, /phone-edge edge-left/);
  assert.doesNotMatch(source, /phone-spine/);
  assert.doesNotMatch(styles, /@keyframes phone-product-flip/);
  assert.match(styles, /phone-3d-ready:not\(\.phone-3d-complete\) \.phone-product/);
  assert.match(styles, /phone-product>\.phone:has\(\.screen\.phone-mode-folder\)/);
  assert.match(styles, /water-drops\.webp/);
  assert.match(styles, /transform:scale\(1\.035,1\.012\)/);
  assert.match(styles, /phone-3d-ready \.phone-product \.status-bar[\s\S]*padding-inline:13px/);
  assert.match(styles, /\.status-time\s*\{[^}]*left:50%[^}]*translate\(-50%,-50%\)/);
  assert.doesNotMatch(styles, /@keyframes phone-dom-handoff/);
  assert.doesNotMatch(styles, /\.edge-left/);
  assert.doesNotMatch(styles, /@keyframes phone-spine-reveal/);
  assert.doesNotMatch(source, /className="back-mark"/);
  assert.match(styles, /animation:fun-portal-open 920ms/);
  assert.match(styles, /animation:fun-icon-arrive 490ms calc\(300ms/);
  assert.match(styles, /@keyframes fun-content-dolly-open/);
  assert.match(styles, /@keyframes fun-page-home-close/);
  assert.match(styles, /transform:translate3d\(var\(--launch-x\),var\(--launch-y\),0\) scale\(var\(--launch-scale-x\),var\(--launch-scale-y\)\)/);
  assert.match(styles, /@keyframes fun-content-close \{ 0%,28%\{opacity:1/);
  assert.match(styles, /@keyframes fun-portal-close/);
  assert.match(styles, /sys-folder \.fun-shelf\.is-compact/);
  assert.doesNotMatch(source, />TX</);
  assert.match(styles, /phone-app-layer\.is-opening\.is-from-icon/);
  assert.match(styles, /backface-visibility:hidden/);
  assert.match(styles, /device-stage\.is-immersive\{translate:none/);
  assert.match(styles, /@media \(max-width:560px\) and \(hover:hover\) and \(pointer:fine\)[\s\S]*?phone-app-layer\.is-fun-app:not\(\.is-from-icon\)[\s\S]*?visibility:visible/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(source, /Draw on this note/);
  assert.match(source, /NOTES_STORAGE_KEY/);
  assert.match(source, /Search notes/);
  assert.match(source, /Undo drawing/);
  assert.match(source, /Redo drawing/);
  assert.match(source, /Toggle eraser/);
  assert.match(source, /stored on this device/);
  assert.doesNotMatch(source, /type="range"/);
  assert.match(source, /radio\.garden/);
  assert.match(source, /THE WILD WEB/);
  assert.match(source, /SAFARI_STAMPS_KEY/);
  assert.match(source, /startExpedition/);
  assert.match(source, /safari-passport/);
  assert.match(source, /safari-starfield/);
  assert.match(source, /safari-compass-glass/);
  assert.doesNotMatch(source, /safari-basecamp/);
  assert.match(styles, /safari-compass/);
  assert.match(styles, /safari-signal-pulse/);
  assert.equal((source.match(/media\/ios4\/icons\//g) ?? []).length, 2);
  assert.doesNotMatch(source, /Photo Portfolio/);
  for (const icon of ["messages", "calendar", "photos", "camera", "weather", "clock", "notes", "phone", "mail", "safari", "music"]) {
    await access(new URL(`../public/media/ios4/icons/${icon}.png`, import.meta.url));
  }
  const safariIcon = await readFile(new URL("../public/media/ios4/icons/safari.png", import.meta.url));
  assert.equal(safariIcon.readUInt32BE(16), 512);
  assert.equal(safariIcon.readUInt32BE(20), 512);
  assert.match(projectSource, /slug: "folio"[\s\S]{0,180}year: "2026"/);
  assert.match(projectSource, /slug: "start-where-you-are"[\s\S]{0,180}year: "2025"/);
  assert.match(projectSource, /slug: "texas-jack"[\s\S]{0,180}year: "2024—2026"/);
  assert.match(projectSource, /slug: "slotronome"[\s\S]{0,180}year: "2025"/);
  assert.match(source, /open\.spotify\.com\/embed\/playlist\/6hYj1RoYJ85hj8c1kaDFJ2/);
  assert.doesNotMatch(source, /appstore|youtube:|id: "about"/i);
});

test("keeps the weather-cinema production catalog internally consistent", async () => {
  const masters = JSON.parse(await readFile(new URL("../production/weather-cinema/masters.json", import.meta.url), "utf8"));
  const videos = JSON.parse(await readFile(new URL("../production/weather-cinema/videos.json", import.meta.url), "utf8"));
  const dataSource = await readFile(new URL("../app/data/weatherCinema.ts", import.meta.url), "utf8");
  const catalogSource = await readFile(new URL("../production/weather-cinema/catalog.mjs", import.meta.url), "utf8");
  const expectedStates = new Set(["sunny:day", "sunny:night", "rainy:day", "rainy:night", "snowy:day", "snowy:night", "foggy:day", "foggy:night"]);
  const curatedCities = ["new-york", "los-angeles", "san-francisco", "chicago", "toronto", "mexico-city", "rio-de-janeiro", "london", "paris", "rome"];

  assert.equal(masters.items.length, 30);
  assert.equal(new Set(masters.items.map((item) => item.slug)).size, 30);
  for (const master of masters.items) {
    assert.match(master.url, /^https:\/\//);
  }
  assert.equal((dataSource.match(/slug: "/g) ?? []).length, 10);
  for (const slug of curatedCities) {
    assert.ok(masters.items.some((master) => master.slug === slug));
    assert.match(dataSource, new RegExp(`slug: "${slug}"`));
    assert.ok(catalogSource.includes(`["${slug}"`));
  }

  const accepted = videos.items.filter((item) => item.qa === "accepted");
  const acceptedKeys = accepted.map((item) => `${item.city}:${item.weather}:${item.light}`);
  assert.equal(new Set(acceptedKeys).size, acceptedKeys.length);
  assert.equal(new Set(accepted.map((item) => item.url)).size, accepted.length);
  for (const item of videos.items) {
    assert.ok(expectedStates.has(`${item.weather}:${item.light}`));
    assert.ok(masters.items.some((master) => master.slug === item.city));
    assert.match(item.url, /^(https:\/\/|\/media\/weather\/cinema\/)/);
    if (item.url.startsWith("/media/weather/cinema/")) {
      await access(new URL(`../public${item.url}`, import.meta.url));
    }
    assert.ok(["accepted", "candidate", "rejected"].includes(item.qa));
  }
});
