(() => {
    const managed = new WeakSet();
    const controllers = new WeakMap();

    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) return "0:00";
        const value = Math.max(0, Math.floor(seconds));
        const hours = Math.floor(value / 3600);
        const minutes = Math.floor(value / 60) % 60;
        const rest = String(value % 60).padStart(2, "0");
        return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
    }

    function makeButton(action, label, icon) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `video-button video-${action}`;
        const image = document.createElement("img");
        image.className = "video-icon";
        image.width = 18;
        image.height = 18;
        image.alt = "";
        button.append(image);
        button.setIcon = (nextIcon, nextLabel) => {
            if (image.dataset.icon !== nextIcon) {
                image.src = `Assets/icons/${nextIcon}.svg`;
                image.dataset.icon = nextIcon;
            }
            button.setAttribute("aria-label", nextLabel);
            button.title = nextLabel;
        };
        button.setIcon(icon, label);
        return button;
    }

    function makeRange(className, label, min, max, step, value) {
        const input = document.createElement("input");
        input.type = "range";
        input.className = `video-range ${className}`;
        input.setAttribute("aria-label", label);
        Object.assign(input, { min, max, step, value });
        return input;
    }

    function enhanceVideo(video) {
        if (managed.has(video) || !video.parentElement || video.closest(".video-player")) return;
        managed.add(video);
        const inGallery = Boolean(video.closest(".project-gallery"));
        const player = document.createElement("div");
        player.className = `video-player ${inGallery ? "video-player--gallery" : "video-player--inline"}`;
        player.tabIndex = 0;
        player.setAttribute("role", "group");
        player.setAttribute("aria-label", video.getAttribute("aria-label") || "Video player");
        video.before(player);
        player.append(video);

        const controls = document.createElement("div");
        controls.className = "video-controls";
        const play = makeButton("play", "Play", "play-fill");
        const time = document.createElement("span");
        time.className = "video-time";
        time.setAttribute("aria-hidden", "true");
        const seek = makeRange("video-seek", "Seek video", 0, 1, 0.1, 0);
        const mute = makeButton("mute", "Mute", "volume-up-fill");
        const volume = makeRange("video-volume", "Volume", 0, 1, 0.05, video.volume);
        const fullscreen = makeButton("fullscreen", "Enter fullscreen", "fullscreen");
        fullscreen.disabled = !player.requestFullscreen && !video.webkitEnterFullscreen;
        controls.append(play, time, seek, mute, volume, fullscreen);

        const status = document.createElement("p");
        status.className = "video-status";
        status.setAttribute("role", "status");
        status.hidden = true;
        player.append(controls, status);

        function syncPlayback() {
            const playing = !video.paused && !video.ended;
            play.setIcon(playing ? "pause-fill" : "play-fill", playing ? "Pause" : "Play");
            player.classList.toggle("is-playing", playing);
        }

        function syncTimeline() {
            const duration = Number.isFinite(video.duration) ? video.duration : 0;
            const current = video.currentTime || 0;
            seek.max = duration || 1;
            seek.disabled = duration <= 0;
            seek.value = current;
            seek.style.setProperty("--video-progress", `${duration ? current / duration * 100 : 0}%`);
            seek.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
            time.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
        }

        function syncVolume() {
            const silent = video.muted || video.volume === 0;
            mute.setIcon(silent ? "volume-mute-fill" : "volume-up-fill", silent ? "Unmute" : "Mute");
            mute.setAttribute("aria-pressed", String(silent));
            volume.value = video.muted ? 0 : video.volume;
            volume.style.setProperty("--video-progress", `${Number(volume.value) * 100}%`);
        }

        function syncFullscreen() {
            const active = document.fullscreenElement === player || Boolean(video.webkitDisplayingFullscreen);
            fullscreen.setIcon(active ? "fullscreen-exit" : "fullscreen", active ? "Exit fullscreen" : "Enter fullscreen");
        }

        async function togglePlay() {
            status.hidden = true;
            if (!video.paused) {
                video.pause();
                return;
            }
            try {
                if (video.ended) video.currentTime = 0;
                await video.play();
            } catch (error) {
                if (error.name !== "AbortError") {
                    status.textContent = "This video could not be played.";
                    status.hidden = false;
                }
            }
        }

        function toggleMute() {
            const silent = video.muted || video.volume === 0;
            if (silent && video.volume === 0) video.volume = 0.5;
            video.muted = !silent;
        }

        async function toggleFullscreen() {
            try {
                if (document.fullscreenElement === player) await document.exitFullscreen();
                else if (player.requestFullscreen) await player.requestFullscreen();
                else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
            } catch {
                status.textContent = "Fullscreen is unavailable in this browser.";
                status.hidden = false;
            }
            syncFullscreen();
        }

        function seekBy(seconds) {
            if (Number.isFinite(video.duration)) {
                video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
                syncTimeline();
            }
        }

        play.addEventListener("click", togglePlay);
        video.addEventListener("click", togglePlay);
        mute.addEventListener("click", toggleMute);
        fullscreen.addEventListener("click", toggleFullscreen);
        seek.addEventListener("input", () => {
            video.currentTime = Number(seek.value);
            syncTimeline();
        });
        seek.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                seekBy(event.key === "ArrowLeft" ? -5 : 5);
            }
        });
        volume.addEventListener("input", () => {
            video.volume = Number(volume.value);
            video.muted = video.volume === 0;
        });
        player.addEventListener("keydown", (event) => {
            if (event.target instanceof HTMLInputElement || event.ctrlKey || event.altKey || event.metaKey) return;
            const key = event.key.toLowerCase();
            if (key === "k" || (key === " " && event.target === player)) {
                event.preventDefault();
                togglePlay();
            } else if (key === "m") {
                event.preventDefault();
                toggleMute();
            } else if (key === "f") {
                event.preventDefault();
                toggleFullscreen();
            } else if (key === "arrowleft" || key === "arrowright") {
                event.preventDefault();
                seekBy(key === "arrowleft" ? -5 : 5);
            }
        });
        ["play", "pause", "ended", "emptied"].forEach((name) => video.addEventListener(name, syncPlayback));
        ["loadedmetadata", "durationchange", "timeupdate", "seeked", "emptied"].forEach((name) => video.addEventListener(name, syncTimeline));
        video.addEventListener("volumechange", syncVolume);
        ["webkitbeginfullscreen", "webkitendfullscreen"].forEach((name) => video.addEventListener(name, syncFullscreen));
        video.addEventListener("error", () => {
            status.textContent = "This video could not be loaded.";
            status.hidden = false;
        });
        controllers.set(player, { syncFullscreen });
        video.controls = false;
        syncPlayback();
        syncTimeline();
        syncVolume();
        syncFullscreen();
    }

    document.addEventListener("fullscreenchange", () => {
        document.querySelectorAll(".video-player").forEach((player) => controllers.get(player)?.syncFullscreen());
    });
    document.querySelectorAll("video").forEach(enhanceVideo);
    new MutationObserver((records) => {
        for (const record of records) {
            for (const node of record.addedNodes) {
                if (!(node instanceof Element)) continue;
                if (node.matches("video")) enhanceVideo(node);
                node.querySelectorAll("video").forEach(enhanceVideo);
            }
        }
    }).observe(document.querySelector("main"), { childList: true, subtree: true });
})();
