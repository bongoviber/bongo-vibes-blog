/* Bongo Vibes Christmas Presents — URL-based music player.
   Add direct MP3/OGG/ WAV URLs in BV_MUSIC_TRACKS below, or manage them in admin.html.
   Use music files you own or are licensed to stream on your website. */
(() => {
  'use strict';
  const DEFAULT_TRACKS = [
    { title: 'Jingle Bells', url: '' },
    { title: 'We Wish You a Merry Christmas', url: '' },
    { title: 'Deck the Halls', url: '' },
    { title: 'Joy to the World', url: '' },
    { title: 'Silent Night', url: '' },
    { title: 'O Christmas Tree', url: '' },
    { title: 'The First Noel', url: '' },
    { title: 'Hark! The Herald Angels Sing', url: '' },
    { title: 'Angels We Have Heard on High', url: '' },
    { title: 'God Rest Ye Merry, Gentlemen', url: '' }
  ];
  window.BV_MUSIC_TRACKS = DEFAULT_TRACKS;
  const $ = id => document.getElementById(id);
  const toggle = $('musicToggle'), picker = $('musicTrack'), volumeSlider = $('musicVolume');
  const nowPlaying = $('nowPlaying'), nextBtn = $('musicNext'), prevBtn = $('musicPrev');
  if (!toggle || !picker || !volumeSlider || !nowPlaying) return;
  const player = new Audio();
  player.preload = 'none';
  player.loop = false;
  let tracks = DEFAULT_TRACKS.slice(), active = 0, playing = false;
  let volume = Number(localStorage.getItem('bvChristmasVolume') || 85);
  volume = Math.max(0, Math.min(100, volume));
  player.volume = volume / 100;
  volumeSlider.value = String(volume);

  function safeUrl(value) {
    try { const u = new URL(String(value || ''), location.href); return u.protocol === 'https:' && !String(value).startsWith('PASTE_') ? u.href : ''; }
    catch (_) { return ''; }
  }
  function renderTracks() {
    const previous = active;
    picker.innerHTML = '';
    tracks.forEach((track, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${index + 1}. ${track.title}${safeUrl(track.url) ? '' : ' (add URL)'}`;
      picker.append(option);
    });
    active = Math.min(previous, Math.max(0, tracks.length - 1));
    picker.value = String(active);
    setTrackLabel();
  }
  function setTrackLabel() {
    const track = tracks[active];
    nowPlaying.textContent = track ? track.title : 'No songs configured';
    picker.value = String(active);
  }
  function play() {
    const track = tracks[active];
    const url = track && safeUrl(track.url);
    if (!url) {
      playing = false;
      toggle.textContent = '▶ Play Christmas music';
      toggle.setAttribute('aria-pressed', 'false');
      nowPlaying.textContent = track ? `${track.title} — add a direct audio URL in Admin` : 'Add music URLs in Admin';
      return;
    }
    if (player.src !== url) player.src = url;
    player.play().then(() => {
      playing = true;
      toggle.textContent = '❚❚ Pause music';
      toggle.setAttribute('aria-pressed', 'true');
      setTrackLabel();
    }).catch(() => {
      playing = false;
      toggle.textContent = '▶ Play Christmas music';
      nowPlaying.textContent = 'Could not play this URL — check that it is a direct audio link';
    });
  }
  function pause() {
    player.pause(); playing = false;
    toggle.textContent = '▶ Play Christmas music';
    toggle.setAttribute('aria-pressed', 'false');
  }
  function choose(index, autoplay = playing) {
    if (!tracks.length) return;
    active = (index + tracks.length) % tracks.length;
    player.pause(); player.removeAttribute('src'); player.load();
    setTrackLabel();
    if (autoplay) play();
  }
  function setVolume(value) {
    volume = Math.max(0, Math.min(100, Number(value) || 0));
    player.volume = volume / 100;
    localStorage.setItem('bvChristmasVolume', String(volume));
  }
  toggle.addEventListener('click', () => playing ? pause() : play());
  picker.addEventListener('change', () => choose(Number(picker.value), playing));
  volumeSlider.addEventListener('input', () => setVolume(volumeSlider.value));
  if (nextBtn) nextBtn.addEventListener('click', () => choose(active + 1, playing));
  if (prevBtn) prevBtn.addEventListener('click', () => choose(active - 1, playing));
  player.addEventListener('ended', () => choose(active + 1, true));
  player.addEventListener('error', () => { nowPlaying.textContent = 'Song unavailable — check its audio URL'; pause(); });

  function applyTracks(list) {
    if (!Array.isArray(list)) return;
    const cleaned = list.slice(0, 30).map(item => ({
      title: String(item.title || 'Christmas song').trim().slice(0, 90),
      url: String(item.url || '').trim()
    })).filter(item => item.title);
    if (!cleaned.length) return;
    const wasPlaying = playing;
    tracks = cleaned;
    renderTracks();
    if (wasPlaying) play();
  }
  window.BVAudio = {
    start: play, stop: pause,
    next: () => choose(active + 1, playing),
    previous: () => choose(active - 1, playing),
    chooseSong: (index) => choose(Number(index), playing),
    setVolume, setTracks: applyTracks,
    sfx: (kind = 'win') => {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        const notes = kind === 'win' ? [659.25, 783.99, 987.77, 1174.66] : kind === 'lose' ? [329.63, 293.66, 261.63] : [880, 659.25];
        notes.forEach((frequency, i) => {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.frequency.value = frequency; osc.type = 'triangle';
          gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.095);
          gain.gain.linearRampToValueAtTime(0.10, ctx.currentTime + i * 0.095 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.095 + 0.22);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.095); osc.stop(ctx.currentTime + i * 0.095 + 0.23);
        });
        setTimeout(() => ctx.close(), 1200);
      } catch (_) {}
    },
    getTracks: () => tracks.slice()
  };
  renderTracks();

  // Live admin-managed playlist. Public read access is limited to this one settings document.
  const config = window.BV_FIREBASE_CONFIG;
  if (config && config.apiKey && config.apiKey !== 'PASTE_YOUR_API_KEY' && window.firebase && firebase.firestore) {
    try {
      if (!firebase.apps.length) firebase.initializeApp(config);
      firebase.firestore().collection('christmasSettings').doc('music').onSnapshot(doc => {
        if (doc.exists && Array.isArray(doc.data().tracks)) applyTracks(doc.data().tracks);
      }, error => console.warn('Christmas playlist live update unavailable:', error.message));
    } catch (error) { console.warn('Christmas playlist setup:', error.message); }
  }
})();
