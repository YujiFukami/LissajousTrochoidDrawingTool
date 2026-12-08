// 遊び方動画（YouTube）。作図画面・使い方のページ（日本語・英語）の全部で使う。
// 動画を差し替えるときは、下の HOWTO_VIDEO_URL だけを書き換える（空にすると、ボタンと動画の欄が消える）。
// 再生ボタンを押すまで YouTube を読み込まない（ページを軽く保つため。youtube-nocookie を使う）。
window.HOWTO_VIDEO_URL = 'https://youtu.be/wJBAlR2egM8';

(function () {
    'use strict';

    function parseVideoId(url) {
        const text = String(url || '').trim();
        if (/^[\w-]{11}$/.test(text)) return text;
        const match = text.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
        return match ? match[1] : '';
    }

    const videoId = parseVideoId(window.HOWTO_VIDEO_URL);
    if (!videoId) return;

    const isEnglish = /^en/i.test(document.documentElement.lang || '');
    const t = (ja, en) => (isEnglish ? en : ja);
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

    // 英語のページでは英語の字幕を最初から出す
    function embedUrl() {
        const params = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1' });
        if (isEnglish) {
            params.set('cc_load_policy', '1');
            params.set('cc_lang_pref', 'en');
            params.set('hl', 'en');
        }
        return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
    }

    // サムネイルと再生ボタン。押すと iframe に入れ替わる
    function buildPlayer() {
        const player = document.createElement('div');
        player.className = 'howto-video-player';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'howto-video-poster';
        button.setAttribute('aria-label', t('遊び方動画を再生', 'Play the how-to video'));
        button.style.backgroundImage = `url("https://i.ytimg.com/vi/${videoId}/hqdefault.jpg")`;
        button.innerHTML = '<span class="howto-video-play" aria-hidden="true"></span>';
        button.addEventListener('click', () => {
            const iframe = document.createElement('iframe');
            iframe.src = embedUrl();
            iframe.title = t('曼荼羅エクストリームの遊び方（動画）', 'How to use Mandala Extreme (video)');
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            player.replaceChildren(iframe);
        });
        player.appendChild(button);
        return player;
    }

    function buildLink() {
        const p = document.createElement('p');
        p.className = 'howto-video-link';
        const a = document.createElement('a');
        a.href = watchUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = t('YouTube で見る', 'Watch on YouTube');
        p.appendChild(a);
        return p;
    }

    let modal = null;
    let lastFocus = null;

    function closeModal() {
        if (!modal) return;
        modal.remove();
        modal = null;
        document.removeEventListener('keydown', onKeydown, true);
        if (lastFocus) lastFocus.focus();
    }

    function onKeydown(event) {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeModal();
        }
    }

    function openModal(opener) {
        if (modal) return;
        lastFocus = opener || document.activeElement;
        modal = document.createElement('div');
        modal.className = 'howto-video-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', t('遊び方動画', 'How-to video'));
        const box = document.createElement('div');
        box.className = 'howto-video-box';
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'howto-video-close';
        close.setAttribute('aria-label', t('閉じる', 'Close'));
        close.textContent = '×';
        close.addEventListener('click', closeModal);
        const player = buildPlayer();
        box.append(close, player, buildLink());
        modal.appendChild(box);
        modal.addEventListener('click', (event) => {
            if (event.target === modal) closeModal();
        });
        document.body.appendChild(modal);
        document.addEventListener('keydown', onKeydown, true);
        // 開いたらすぐ再生する（ボタンを押した操作の続きなので自動再生が許される）
        player.querySelector('.howto-video-poster').click();
        close.focus();
    }

    function setup() {
        document.querySelectorAll('[data-howto-video]').forEach((button) => {
            button.hidden = false;
            button.addEventListener('click', () => openModal(button));
        });
        document.querySelectorAll('.howto-video-section').forEach((section) => {
            const slot = section.querySelector('.howto-video-slot');
            if (slot) slot.replaceChildren(buildPlayer(), buildLink());
            section.hidden = false;
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setup);
    } else {
        setup();
    }
})();
