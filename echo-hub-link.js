// ============================================================
// ECHO HUB LINK (shared by every Echo game and the Echo Hub)
// Copyright 2025 Asa Hartz Games - FREE for the community
//
// BLIND FIRST. ALWAYS.
//
// THIS FILE IS THE SAME IN EVERY ECHO GAME. Each game keeps its
// own copy, so no game depends on another being online. If you
// change it in one game, copy it to the others.
//
// WHAT IT DOES
// - "hub" (or "main menu", "other games") goes back to the Echo Hub.
// - "donate" explains donations, and "donate yes" opens the page.
// - Adds two hidden links for screen readers: back to the hub, and
//   donate. A screen reader user never needs the microphone for them.
//
// WHAT LEAVES THE DEVICE
// Nothing. This file has no tracking, no counters and no cookies.
// It only moves the page to the hub or the donation page when the
// player asks.
//
// TO TURN ON DONATIONS: put the donation page address in DONATE_URL
// below, in every copy of this file. While it is empty, "donate"
// says donations are coming soon and no donate link is shown.
// ============================================================

(function () {

    if (window.EchoHubLink) return;   // already loaded

    var SETTINGS = {
        hubUrl: 'https://ace0420.github.io/Echo-Hub-and-launcher-/',
        hubName: 'Echo Hub',
        donateUrl: ''
    };

    var pending = '';       // 'hub' or 'donate' while waiting for "yes"
    var hooks = {
        say: null,          // how this game speaks one line
        isBusy: null,       // returns true if leaving now would lose progress
        isHub: false        // true only on the hub page itself
    };

    function sayLine(text) {
        if (hooks.say) hooks.say(text);
    }

    // Plain lowercase words with a space at each end, so whole words can be matched.
    function plain(text) {
        return ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    }

    function heardAny(said, words) {
        for (var i = 0; i < words.length; i++) {
            if (said.indexOf(' ' + words[i] + ' ') !== -1) return true;
        }
        return false;
    }

    var HUB_WORDS = ['hub', 'echo hub', 'hug', 'hob', 'main menu', 'other games', 'more games', 'game list', 'switch game', 'change game', 'leave game', 'home page'];
    var DONATE_WORDS = ['donate', 'donation', 'donations', 'support us', 'tip jar', 'contribute', 'support the games'];
    var YES_WORDS = ['yes', 'yeah', 'yep', 'confirm', 'okay', 'ok', 'sure', 'go'];
    var NO_WORDS = ['no', 'nope', 'cancel', 'stay', 'never mind', 'nevermind'];

    function donationsOn() {
        return /^https:\/\//.test(SETTINGS.donateUrl);
    }

    function go(url) {
        // A short pause, so the last line can start before the page changes.
        setTimeout(function () { window.location.href = url; }, 1800);
    }

    function goToHub() {
        pending = '';
        sayLine('Going to the ' + SETTINGS.hubName + '.');
        go(SETTINGS.hubUrl);
    }

    function openDonate() {
        pending = '';
        sayLine('Opening the donation page. Thank you. Use your browser back button to return.');
        go(SETTINGS.donateUrl);
    }

    function askHub() {
        if (hooks.isHub) {
            sayLine('You are already at the ' + SETTINGS.hubName + '. Say games to hear the list.');
            return;
        }
        if (hooks.isBusy && hooks.isBusy()) {
            pending = 'hub';
            sayLine('Leaving now ends what you are playing. Say hub yes to go to the ' + SETTINGS.hubName + ', or hub no to stay.');
            return;
        }
        goToHub();
    }

    function askDonate() {
        if (!donationsOn()) {
            sayLine('Echo games are free, and they always will be. A way to donate is coming soon. Thank you for asking.');
            return;
        }
        pending = 'donate';
        sayLine('Echo games are free, and they always will be. Donations are never required, and they help keep the games coming. ' +
                'Nothing about you is tracked. Say donate yes to open the donation page, or donate no to keep playing.');
    }

    // True if what was heard is meant for this file. Call before the game's own commands.
    function isCommand(heardText) {
        var said = plain(heardText);
        if (heardAny(said, HUB_WORDS) || heardAny(said, DONATE_WORDS)) return true;
        // A bare "yes" or "no" right after a question this file asked. Nothing else
        // in the sentence, so "go north" is never taken as "yes, leave the game".
        if (pending && /^(yes|yeah|yep|confirm|okay|ok|sure|no|nope|cancel|stay|never ?mind)( (please|thanks|thank you))?$/.test(said.trim())) return true;
        // Any other command means the player moved on, so the question is dropped.
        // A "yes" later on is then an answer to the game, not to this file.
        pending = '';
        return false;
    }

    function handleCommand(heardText) {
        var said = plain(heardText);
        var wantsHub = heardAny(said, HUB_WORDS);
        var wantsDonate = heardAny(said, DONATE_WORDS);
        var yes = heardAny(said, YES_WORDS);
        var no = heardAny(said, NO_WORDS);

        if (!wantsHub && !wantsDonate && pending) {
            if (pending === 'hub') wantsHub = true; else wantsDonate = true;
        }

        if (no) {
            pending = '';
            sayLine('No problem. Carry on.');
            return;
        }
        if (wantsDonate) {
            if (yes && pending === 'donate' && donationsOn()) return openDonate();
            return askDonate();
        }
        if (wantsHub) {
            if (yes && pending === 'hub') return goToHub();
            return askHub();
        }
    }

    // One line for a game's help, so every game says it the same way.
    function helpLine() {
        if (hooks.isHub) return 'Say donate to hear how to support the games.';
        return 'Say hub to go back to the ' + SETTINGS.hubName + ', or donate to support the games.';
    }

    // Hidden links for screen readers. They stay off screen, so the big
    // tap button still fills the whole screen for everyone else.
    function addLinks() {
        if (!document.body) return;
        var nav = document.createElement('nav');
        nav.setAttribute('aria-label', 'Echo links');
        nav.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
        if (!hooks.isHub) {
            var hub = document.createElement('a');
            hub.href = SETTINGS.hubUrl;
            hub.textContent = 'Back to the ' + SETTINGS.hubName + ', all Echo games';
            nav.appendChild(hub);
        }
        if (donationsOn()) {
            var give = document.createElement('a');
            give.href = SETTINGS.donateUrl;
            give.rel = 'noopener';
            give.textContent = 'Donate to support free Echo games';
            nav.appendChild(give);
        }
        if (nav.childNodes.length) document.body.appendChild(nav);
    }

    // A game calls this once, to say how it speaks.
    function init(options) {
        options = options || {};
        hooks.say = options.say || null;
        hooks.isBusy = options.isBusy || null;
        hooks.isHub = !!options.isHub;
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', addLinks);
        } else {
            addLinks();
        }
    }

    window.EchoHubLink = {
        SETTINGS: SETTINGS,
        init: init,
        isCommand: isCommand,
        handleCommand: handleCommand,
        helpLine: helpLine,
        donationsOn: donationsOn
    };

    // ------------------------------------------------------------
    // END OF ECHO HUB LINK
    // Making accessibility the norm in blind gaming.
    // ------------------------------------------------------------

})();
