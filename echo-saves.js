// ============================================================
// ECHO SAVES (shared by Echo Tactical Ops, Blackjack and Story Paths)
// Copyright 2025 Asa Hartz Games - FREE for the community
//
// BLIND FIRST. ALWAYS.
//
// Saves by name, with the same words as Echo Dungeon, so several
// people can share one phone:
//   "save"            saves, and asks for a name the first time
//   "save Bob"        saves under that name
//   "load Bob"        carries on as Bob
//   "list saves"      says who has a saved game
//   "delete save Bob" erases it, after asking
//   "new player"      starts fresh under a new name
//
// THIS FILE IS THE SAME IN EVERY GAME THAT HAS IT. If you change it
// in one game, copy it to the others.
//
// HOW IT WORKS
// The game keeps its own save exactly where it always did, so games
// saved before names existed carry on as they were. This file keeps
// one copy per name beside it. Loading a name puts that copy where
// the game looks. A game without a name is never thrown away: it is
// kept as "Player One" when somebody else takes over.
//
// Everything stays on this device. Nothing is sent anywhere.
// ============================================================

(function () {

    if (window.EchoSaves) return;   // already loaded

    const NUMBER_NAMES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

    // "Player 1" and "player one" are the same name.
    function plain(text) {
        return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
            .replace(/\b[1-9]\b/g, function (d) { return NUMBER_NAMES[d - 1]; });
    }

    // Turns "my name is bob" into "Bob". Returns '' if no name is left.
    function nameFrom(text) {
        return plain(text)
            .replace(/^(it is|it s|i am|i m|my name is|the name is|name|call me|call it|under|as)\b/, '')
            .trim().split(' ').slice(0, 3)
            .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
    }

    // A game calls this once:
    //   id           a short word, so each game keeps its own names
    //   say(lines)   how the game speaks
    //   take()       everything worth saving, as plain data
    //   put(data)    makes that data the current game. null means a fresh start
    //   started()    true if there is anything to lose
    //   about(data)  a few words on how far it got, like "300 credits"
    //   busy()       a sentence if switching now would lose something, or ''
    //   open(lines)  opens the game after a switch, saying these lines first
    function create(game) {
        const PREFIX = 'echoNamed_' + game.id + '_';
        const CURRENT = 'echoNamedCurrent_' + game.id;
        let asking = '';        // '', 'save', 'new', 'choose' or 'delete'
        let doomed = null;      // the save "delete" is asking about
        let current = '';       // whose game this is, or '' if it has no name
        try { current = localStorage.getItem(CURRENT) || ''; } catch (e) {}

        function setCurrent(name) {
            localStorage.setItem(CURRENT, name);
            current = name;
        }

        function write(name) {
            localStorage.setItem(PREFIX + plain(name), JSON.stringify({ name: name, timestamp: Date.now(), data: game.take() }));
        }

        // The game calls this whenever it saves itself.
        function keep() {
            if (!current) return;
            try { write(current); } catch (e) { /* the game's own save still works */ }
        }

        // Every named save, newest first.
        function all() {
            const list = [];
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (!key || key.indexOf(PREFIX) !== 0) continue;
                    try {
                        const s = JSON.parse(localStorage.getItem(key));
                        if (s && s.name && s.data) list.push({ key: key, name: s.name, plain: plain(s.name), data: s.data, timestamp: s.timestamp || 0 });
                    } catch (e) { /* skip one that cannot be read */ }
                }
            } catch (e) {}
            return list.sort(function (a, b) { return b.timestamp - a.timestamp; });
        }

        function exact(name) {
            return all().find(function (s) { return s.plain === plain(name); }) || null;
        }

        // A near miss is fine for loading, like "lisa" heard as "lissa".
        function find(name) {
            const said = plain(name);
            return exact(said) || all().find(function (s) {
                return said.length >= 4 && s.plain.length >= 4 && (s.plain.indexOf(said) === 0 || said.indexOf(s.plain) === 0);
            }) || null;
        }

        function unnamed() { return !current && game.started(); }

        function line(s) { return s.name + ', ' + game.about(s.data) + '.'; }

        function listLines() {
            const saves = all();
            const lines = saves.map(line);
            if (unnamed()) lines.push('One game without a name, ' + game.about(game.take()) + '.');
            return lines;
        }

        function tellList() {
            const lines = listLines();
            if (!lines.length) return game.say(['No saved games yet. Say save and your name, like save Bob.']);
            lines.unshift('You have ' + lines.length + ' saved game' + (lines.length > 1 ? 's' : '') + '.');
            if (current) lines.push('You are playing as ' + current + '.');
            lines.push(all().length ? 'Say load and a name, or new player.' : 'Say save and your name to give it one.');
            game.say(lines);
        }

        // Makes sure the game being left can be found again.
        function stash() {
            if (current) { write(current); return []; }
            if (!unnamed()) return [];
            let n = 0;
            while (exact('player ' + (NUMBER_NAMES[n] || n + 1))) n++;
            const word = NUMBER_NAMES[n] || String(n + 1);
            const name = 'Player ' + word.charAt(0).toUpperCase() + word.slice(1);
            write(name);
            return ['The game without a name is kept as ' + name + '.'];
        }

        // Nothing changes hands unless the old game was kept safely first.
        function change(name, data, lines) {
            try {
                const kept = stash();
                setCurrent(name);
                game.put(data);
                keep();
                game.open(kept.concat(lines));
            } catch (e) {
                game.say(['This phone could not save, so nothing was changed.']);
            }
        }

        function load(name) {
            const s = find(name);
            if (!s) return game.say(['No saved game named ' + nameFrom(name) + '. Say list saves to hear them.']);
            if (game.busy()) return game.say([game.busy()]);
            asking = '';
            if (s.name === current) return game.open(['You are already playing as ' + s.name + '.']);
            change(s.name, s.data, ['Welcome back, ' + s.name + '!']);
        }

        function taken(name) {
            game.say(['You already have a saved game named ' + name + '. Say load ' + name + ' to play it, or say a different name.']);
        }

        function saveAs(text) {
            const name = nameFrom(text);
            if (!name) {
                asking = 'save';
                return game.say(['What name should I save it under? Tap and say a name.']);
            }
            const other = exact(name);
            if (other && other.name !== current) { asking = 'save'; return taken(other.name); }
            asking = '';
            try {
                // Already playing as somebody: their save stays, and play goes on under the new name.
                if (current) write(current);
                write(name);
                setCurrent(name);
                game.say(['Game saved! Say load ' + name + ' to continue later.']);
            } catch (e) {
                game.say(['Error saving game. Please try again.']);
            }
        }

        function newPlayer(text) {
            const name = nameFrom(text);
            if (!name) {
                asking = 'new';
                return game.say(['A new player! Tap and say your name.']);
            }
            const other = exact(name);
            if (other) { asking = 'new'; return taken(other.name); }
            asking = '';
            change(name, null, ['Welcome, ' + name + '!']);
        }

        function askDelete(text) {
            if (!plain(text)) return game.say(['Say delete save, then the name. Say list saves to hear them.']);
            // The whole name must match, so a near miss never picks the wrong game.
            const s = exact(text);
            if (!s) return game.say(['No saved game named ' + nameFrom(text) + '. Say list saves to hear them.']);
            if (s.name === current && game.busy()) return game.say([game.busy()]);
            asking = 'delete';
            doomed = s;
            game.say(['This erases ' + line(s) + ' It cannot be undone. Say yes to erase, or no to keep ' + s.name + '.']);
        }

        function answerDelete(said) {
            const s = doomed;
            asking = '';
            doomed = null;
            if (!/^(yes|yeah|yep|confirm|sure)\b/.test(said) || /\b(no|not|nope)\b/.test(said)) {
                return game.say([s.name + ' is safe. Nothing was erased.']);
            }
            try {
                localStorage.removeItem(s.key);
                if (s.name !== current) return game.say([s.name + ' is erased.']);
                setCurrent('');
                game.put(null);
                game.open([s.name + ' is erased.', 'This is a fresh start.']);
            } catch (e) {
                game.say(['Error deleting save.']);
            }
        }

        function chooseAgain(said) {
            game.say([(said && said !== 'help' ? 'I heard ' + said + '. ' : '') + 'Say load, then the name. Say list saves to hear them, or new player to start fresh.' +
                (unnamed() ? ' Say continue for the game without a name.' : '')]);
        }

        // Several saves on this phone: ask who is playing. Returns false if there is no need to.
        function start() {
            const lines = listLines();
            if (lines.length < 2) return false;
            asking = 'choose';
            game.say(['Welcome back! You have ' + lines.length + ' saved games.'].concat(lines, [
                'Tap and say load, then the name. Or say new player to start fresh.' + (unnamed() ? ' Say continue for the game without a name.' : '')]));
            return true;
        }

        // Returns true if what was heard was meant for this file.
        function handle(text) {
            const said = plain(text);
            let m;

            if (asking === 'delete') { answerDelete(said); return true; }

            if (/^(list|show|hear) (my |the |all )*(saves?|saved|safes?|players)\b|^(saves|saved games|who is playing)$/.test(said)) {
                if (asking !== 'choose') asking = '';
                tellList();
                return true;
            }
            if ((m = /^(?:delete|erase) (?:my |the )*(?:saves?|saved|safe|player)(?: games?)?(?: |$)(.*)$/.exec(said)) ||
                (m = /^(?:delete|erase) (.+)$/.exec(said)) && exact(m[1])) {
                askDelete(m[1]);
                return true;
            }
            if (/^(start |make |create )?(a )?new (player|hero|character|game)$/.test(said)) {
                if (game.busy()) game.say([game.busy()]); else newPlayer('');
                return true;
            }
            // "Load out" is gear, and in a fight a stray "load" is a clipped "reload".
            m = /^(?:load|lode|play as|continue as)(?: |$)(.*)$/.exec(said);
            if (m && !/^out\b/.test(m[1])) {
                const name = m[1].replace(/^(my |the |saved |game )+/, '').replace(/^game$/, '');
                if (game.busy() && !find(name)) return false;
                if (name) load(name); else tellList();
                return true;
            }

            if (asking === 'choose') {
                if (unnamed() && /^(continue|carry on|resume)\b/.test(said)) { asking = ''; game.open(['Carrying on.']); }
                else if (find(said)) load(said);
                else chooseAgain(said);
                return true;
            }

            if ((m = /^save(?: |$)(.*)$/.exec(said))) {
                const name = m[1].replace(/^(it|please|(my |the |this )*(game|progress|career|story|chips))\b ?/, '');
                saveAs(name || current);
                return true;
            }

            if (asking) {
                if (/^(no|nope|cancel|stop|never ?mind)\b/.test(said)) {
                    asking = '';
                    game.say(['Okay. Carry on.']);
                } else if (!said || said === 'help') {
                    game.say(['Tap and say a name, or say cancel.']);
                } else if (asking === 'save') saveAs(said); else newPlayer(said);
                return true;
            }
            return false;
        }

        return {
            start: start,
            handle: handle,
            keep: keep,
            name: function () { return current; },
            waiting: function () { return !!asking; },
            confirming: function () { return asking === 'delete'; },
            helpLine: function () {
                return 'Sharing this phone? Say save and your name, load and a name, list saves, new player, or delete save and a name.';
            }
        };
    }

    window.EchoSaves = { create: create, plain: plain };

})();
