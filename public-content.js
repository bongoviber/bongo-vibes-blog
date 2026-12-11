/* Public-facing Firebase listeners: published content updates without a refresh. */
(() => {
  'use strict';
  const starterGifts = [
    { title: 'Personalised photo frame', body: 'Turn a favourite family moment into a gift someone can keep close.' },
    { title: 'Christmas care hamper', body: 'Pack favourite snacks, tea, a handwritten note and a small treat.' },
    { title: 'A book picked just for them', body: 'Choose a story, journal or practical guide that fits their interests.' },
    { title: 'Warm blanket and cosy socks', body: 'A thoughtful comfort bundle for quiet holiday evenings.' },
    { title: 'Family game night kit', body: 'Bring everyone together with a simple board game and festive snacks.' },
    { title: 'Handmade memory booklet', body: 'Collect photos, little notes and shared memories in one personal gift.' }
  ];
  window.BVPublishedGifts = starterGifts.slice();
  const config = window.BV_FIREBASE_CONFIG;
  const isConfigured = config && config.apiKey && config.apiKey !== 'PASTE_YOUR_API_KEY';
  const listBox = document.getElementById('adminLonglists');
  const storyBox = document.getElementById('adminStories');
  const giftBox = document.getElementById('liveGiftIdeas');
  const experienceBox = document.getElementById('liveExperiences');
  const wishBox = document.getElementById('liveWishes');
  const wishForm = document.getElementById('wishForm');
  const wishStatus = document.getElementById('wishStatus');

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function addImage(parent, url, alt) {
    if (!url) return;
    let safeImageUrl;
    try { const parsed = new URL(String(url), location.href); if (parsed.protocol !== 'https:') return; safeImageUrl = parsed.href; } catch (_) { return; }
    const img = node('img');
    img.src = safeImageUrl;
    img.alt = alt || 'Christmas content image';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove();
    parent.append(img);
  }
  function renderGiftCards(items, isStarter = false) {
    if (!giftBox) return;
    giftBox.innerHTML = '';
    items.forEach(item => {
      const card = node('article', 'live-gift-card');
      addImage(card, item.imageUrl, item.title);
      const copy = node('div', 'live-gift-copy');
      copy.append(node('small', '', isStarter ? 'GIFT INSPIRATION' : 'A GIFT IDEA FROM OUR ADMIN'));
      copy.append(node('h3', '', item.title || 'Christmas gift idea'));
      copy.append(node('p', '', item.body || 'A little inspiration for sharing joy.'));
      card.append(copy);
      giftBox.append(card);
    });
  }
  function showConfigMessage() {
    if (wishStatus) wishStatus.textContent = 'The Christmas wish wall will go live after the Firebase setup is completed.';
  }
  if (!isConfigured || !window.firebase || !firebase.firestore || !firebase.auth) {
    renderGiftCards(starterGifts, true);
    showConfigMessage();
    return;
  }

  try {
    if (!firebase.apps.length) firebase.initializeApp(config);
    const db = firebase.firestore();
    const auth = firebase.auth();

    db.collection('christmasContent').where('published', '==', true).onSnapshot(snapshot => {
      const records = [];
      snapshot.forEach(doc => records.push({ id: doc.id, ...doc.data() }));
      records.sort((a, b) => {
        const ta = a.updatedAt && a.updatedAt.toMillis ? a.updatedAt.toMillis() : (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0);
        const tb = b.updatedAt && b.updatedAt.toMillis ? b.updatedAt.toMillis() : (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0);
        return tb - ta;
      });
      const liveGifts = records.filter(item => item.type === 'gift');
      window.BVPublishedGifts.splice(0, window.BVPublishedGifts.length, ...(liveGifts.length ? liveGifts : starterGifts));
      renderPublicContent(records);
    }, error => {
      console.warn('Published Christmas content is unavailable:', error);
      if (listBox) listBox.textContent = 'Christmas lists will appear here when the Firebase connection is ready.';
    });

    db.collection('christmasWishes').where('approved', '==', true).onSnapshot(snapshot => {
      if (!wishBox) return;
      wishBox.innerHTML = '';
      const wishes = [];
      snapshot.forEach(doc => wishes.push(doc.data()));
      wishes.sort((a, b) => {
        const ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      });
      wishes.slice(0, 12).forEach(item => {
        const card = node('article', 'wish-card');
        card.append(node('div', 'wish-sparkle', '✦'));
        card.append(node('p', '', item.message || 'A Christmas wish'));
        card.append(node('small', '', `— ${item.name || 'A Christmas friend'}`));
        wishBox.append(card);
      });
      if (!wishes.length) wishBox.append(node('div', 'wish-placeholder', '✨ Be the first to send a Christmas wish.'));
    }, error => {
      console.warn('Christmas wishes could not be loaded:', error);
    });

    if (wishForm) {
      wishForm.addEventListener('submit', async event => {
        event.preventDefault();
        const name = document.getElementById('wishName').value.trim();
        const message = document.getElementById('wishMessage').value.trim();
        if (!name || !message || message.length > 240) return;
        const submit = wishForm.querySelector('button[type="submit"]');
        const lastSent = Number(localStorage.getItem('bvChristmasWishLastSentAt') || 0);
        const waitMs = 60000 - (Date.now() - lastSent);
        if (waitMs > 0) { wishStatus.textContent = `Please wait ${Math.ceil(waitMs / 1000)} seconds before sending another wish.`; return; }
        submit.disabled = true;
        wishStatus.textContent = 'Sending your wish...';
        try {
          let user = auth.currentUser;
          if (!user) {
            const credential = await auth.signInAnonymously();
            user = credential.user;
          }
          await db.collection('christmasWishes').add({
            name: name.slice(0, 40),
            message: message.slice(0, 240),
            approved: false,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            visitorUid: user.uid
          });
          localStorage.setItem('bvChristmasWishLastSentAt', String(Date.now()));
          wishForm.reset();
          wishStatus.textContent = 'Thank you! Your wish has been sent for a quick review before it appears on the wall. 🎄';
        } catch (error) {
          wishStatus.textContent = error.code === 'permission-denied'
            ? 'Your wish could not be sent. Please check the published Christmas Firestore rules and Anonymous sign-in setting.'
            : 'Your wish could not be sent. Please check your connection and try again.';
        } finally {
          submit.disabled = false;
        }
      });
    }

    function renderPublicContent(records) {
      if (listBox) listBox.innerHTML = '';
      if (storyBox) storyBox.innerHTML = '';
      if (giftBox) giftBox.innerHTML = '';
      if (experienceBox) experienceBox.innerHTML = '';
      records.forEach(item => {
        if (item.type === 'longlist' || item.type === 'list') {
          if (!listBox) return;
          const card = node('article', 'admin-longlist-card');
          addImage(card, item.imageUrl, item.title);
          card.append(node('small', 'live-content-tag', 'COMMUNITY FAVOURITE LIST'));
          card.append(node('h3', '', item.title || 'Christmas favourites'));
          const ul = node('ul');
          (item.body || '').split(/\n|,/).map(value => value.trim()).filter(Boolean).forEach(value => ul.append(node('li', '', value)));
          card.append(ul);
          listBox.append(card);
        } else if (item.type === 'story') {
          if (!storyBox) return;
          const card = node('article', 'admin-story-card');
          addImage(card, item.imageUrl, item.title);
          card.append(node('small', '', 'A STORY FROM BONGO VIBES'));
          card.append(node('h3', '', item.title || 'Christmas story'));
          if (item.summary) card.append(node('p', 'story-summary', item.summary));
          card.append(node('p', '', item.summary || (item.body || '').slice(0, 170)));
          const read = node('button', 'story-read-open', 'Read full story ↗');
          read.type = 'button';
          read.dataset.storyTitle = item.title || 'Christmas story';
          read.dataset.storyBody = item.body || '';
          read.dataset.storyImage = item.imageUrl || '';
          card.append(read);
          storyBox.append(card);
        } else if (item.type === 'experience') {
          if (!experienceBox) return;
          const card = node('article', 'live-experience-card');
          addImage(card, item.imageUrl, item.title);
          const copy = node('div', 'live-experience-copy');
          copy.append(node('small', '', 'A NEW CHRISTMAS EXPERIENCE'));
          copy.append(node('h3', '', item.title || 'Christmas experience'));
          copy.append(node('p', '', item.body || item.summary || 'A new moment to enjoy this Christmas.'));
          card.append(copy);
          experienceBox.append(card);
        } else if (item.type === 'gift') {
          if (!giftBox) return;
          const card = node('article', 'live-gift-card');
          addImage(card, item.imageUrl, item.title);
          const copy = node('div', 'live-gift-copy');
          copy.append(node('small', '', 'A GIFT IDEA FROM OUR ADMIN'));
          copy.append(node('h3', '', item.title || 'Christmas gift idea'));
          copy.append(node('p', '', item.body || 'A little inspiration for sharing joy.'));
          card.append(copy);
          giftBox.append(card);
        }
      });
      if (giftBox && !giftBox.children.length) renderGiftCards(starterGifts, true);
    }
  } catch (error) {
    console.warn('Christmas Firebase setup is incomplete:', error);
    showConfigMessage();
  }
})();
