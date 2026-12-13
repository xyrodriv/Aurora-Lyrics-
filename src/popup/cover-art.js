// Bundled artwork and silent recordings of the extension.
const visuals = {
  "ytmod-spicy-lyrics": [
    "dawn",
    "lyrics",
    "Follow every word as it’s sung, in the lyrics tab or full screen.",
  ],
  "ytmod-winter": ["winter", "", "Let snow drift across YouTube Music."],
  "ytmod-dynamic": ["kawarp", "waves", "Turn album art into a moving backdrop that responds to the music."],
  "apple-music": ["flow", "record", "Give the player a frosted finish and your lyrics more room."],
  "ytmod-smooth-motion": ["flow", "motion", "Smooth out page changes and player transitions."],
  "ytmod-animated-art": ["art", "albums", "Bring supported album covers to life."],
  "ytmod-sleep-timer": ["timer-preview", "timer", "Fade out your music as you fall asleep."],
  "ytmod-pip-lyrics": ["sun", "pip", "Keep lyrics in view while you work."],
  "ytmod-next-up": ["kawarp", "queue", "See the next song in your player bar."],
  "ytmod-song-notes": ["sun", "paper", "Save private notes for each song."],
  "snippet-track-toast": ["art", "toast", "See a notification when the track changes."],
  "snippet-centered-home": ["winter", "center", "Center your YouTube Music home feed."],
  "snippet-npv-panel": ["kawarp", "npv", "Keep the current track beside your library."],
  "snippet-arrow-seek": ["flow", "keys", "Seek with the left and right arrow keys."],
  "snippet-gapless-playback": ["art", "waveform", "Keep the music going between tracks."],
};
const paths = {
  market:
    "M3 10V5Q3 3 5 3H10V10ZM14 3H19Q21 3 21 5V10H14ZM3 14H10V21H5Q3 21 3 19ZM14 14H21V19Q21 21 19 21H14Z",
  installed: "M4 7H20V20H4ZM3 3H21V7H3ZM9 11H15",
  settings:
    "M3 7H6M10 7H21M3 17H14M18 17H21M6 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  community:
    "M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M17 13q5 1 5 6",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z",
  channel: "M10 3L6 21M18 3L14 21M4 9H21M3 15H20",
  diagnostics: "M2 12H7L10 4L14 20L17 12H22",
  updates: "M3 4V10H9M3 10A9 9 0 1 1 5 18M12 7V12L15 14",
  left: "M15 5L8 12L15 19",
  right: "M9 5L16 12L9 19",
  back: "M11 5L4 12L11 19M5 12H21",
  external: "M6 18L18 6M7 6H18V17",
  check: "M4 12L10 18L20 6",
  plus: "M12 4V20M4 12H20",
  list: "M3 5H5M9 5H21M3 12H5M9 12H21M3 19H5M9 19H21",
  play: "M6 4V20L20 12Z",
  pause: "M7 5H9V19H7ZM15 5H17V19H15Z",
  prev: "M19 5V19L7 12ZM5 5V19",
  next: "M5 5V19L17 12ZM19 5V19",
  music:
    "M9 17V5L20 3V15M9 9L20 7M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0",
  star: "M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z",
};
function icon(key) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[key] + '"/></svg>';
}
const clips = {
  "ytmod-animated-art": "after-hours",
  "ytmod-spicy-lyrics": "synced",
  "ytmod-dynamic": "swirl",
  "ytmod-winter": "snowfall",
  "ytmod-smooth-motion": "drawer",
};
const shots = {
  "snippet-centered-home": "home",
};
function cover(ext) {
  const file = clips[ext.id] || shots[ext.id];
  if (file) {
    const url = "art/" + file;
    return (
      '<div class="cover capture" aria-hidden="true"><img alt="" src="' +
      url +
      '.webp">' +
      (clips[ext.id]
        ? '<video muted loop playsinline disablepictureinpicture preload="none" src="' +
          url +
          '.webm"></video>'
        : "") +
      "</div>"
    );
  }
  const [bg, style] = visuals[ext.id] || ["art", ""];
  const art = {
    record: '<i class="vinyl"></i><i class="sleeve"></i>',
    albums: '<i class="album"></i><i class="album"></i><i class="album"></i>',
    keys: "<kbd>←</kbd><kbd>→</kbd>",
    paper: '<div class="paper"><b>Song notes</b><i></i><i></i><i></i>' + icon("music") + "</div>",
    timer: '<img alt="" src="art/timer.webp">',
    pip: '<div class="pip">We come alive</div>',
    toast:
      '<div class="mini"><i></i><span>Afterglow<br><small>Now playing</small></span>' +
      icon("pause") +
      "</div>",
    queue:
      '<div class="mini"><i></i><span>Up next<br><small>Afterglow</small></span>' + icon("next") + "</div>",
    center: '<div class="window"><i></i><i></i><i></i></div>',
    npv: '<div class="mini tall"><i></i>' + icon("prev") + icon("play") + icon("next") + "</div>",
    motion:
      '<div class="motion">' +
      Array.from({ length: 12 }, (_, n) => '<i style="--n:' + n + '"></i>').join("") +
      "</div>",
    waveform:
      '<div class="waveform">' +
      Array.from(
        { length: 56 },
        (_, i) =>
          '<i style="height:' + (9 + Math.abs(Math.sin(i * 0.36) * Math.cos(i * 0.117)) * 88) + '%"></i>',
      ).join("") +
      "</div>",
  };
  const wash = ["record", "npv", "keys", "queue", "toast", "pip", "waveform", "paper", "timer"].includes(
    style,
  )
    ? '<video class="wash" muted loop playsinline disablepictureinpicture preload="none" poster="art/kw-' +
      style +
      '.webp" src="art/kw-' +
      style +
      '.webm"></video>'
    : "";
  return (
    '<div class="cover ' +
    bg +
    " visual-" +
    style +
    '" aria-hidden="true">' +
    wash +
    (art[style] || "") +
    "</div>"
  );
}
