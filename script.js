// Se esistono piu file, viene usato il primo formato disponibile in questo ordine.
const logoFormats = ["png", "gif", "jpg", "jpeg", "webp", "avif", "svg"];
const profileLogo = document.getElementById("profile-logo");

function loadLogo(index = 0) {
    if (!profileLogo || index >= logoFormats.length) return;

    const candidate = new Image();
    candidate.onload = () => {
        profileLogo.src = candidate.src;
        profileLogo.hidden = false;
    };
    candidate.onerror = () => loadLogo(index + 1);
    candidate.src = `Assets/logo.${logoFormats[index]}`;
}

loadLogo();

const sectionButtons = document.querySelectorAll("[data-section]");

function showSection(sectionId) {
    const button = [...sectionButtons].find((item) => item.dataset.section === sectionId);
    if (!button) return;
    document.querySelectorAll("main video").forEach((video) => video.pause());
    sectionButtons.forEach((item) => {
        const isActive = item === button;
        document.getElementById(item.dataset.section).hidden = !isActive;
        if (isActive) item.setAttribute("aria-current", "page");
        else item.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
}

sectionButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const targetHash = `#${button.dataset.section}`;
        if (location.hash === targetHash) {
            showLinkedSection();
            window.dispatchEvent(new CustomEvent("section-selected", { detail: button.dataset.section }));
        } else {
            location.hash = targetHash;
        }
    });
});

function showLinkedSection() {
    showSection(location.hash.slice(1).split("/")[0] || "myself");
}

showLinkedSection();
window.addEventListener("hashchange", showLinkedSection);

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.getElementById("main-nav");
const mainContent = document.querySelector("main");
const mobileLayout = window.matchMedia("(max-width: 640px)");
let menuAnimation = null;

function setMenuOpen(open, restoreFocus = false) {
    const isOpen = open && mobileLayout.matches;
    // Riparte dalla posizione corrente anche se si preme di nuovo durante il movimento.
    const currentClip = getComputedStyle(mainNav).clipPath;
    menuAnimation?.cancel();
    menuAnimation = null;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    if (restoreFocus) menuToggle.focus();

    if (!mobileLayout.matches) {
        mainNav.classList.remove("is-open", "is-closing");
        mainNav.inert = false;
        document.body.classList.remove("menu-open");
        mainContent.inert = false;
        return;
    }

    mainNav.classList.add("is-open");
    mainNav.classList.toggle("is-closing", !isOpen);
    mainNav.inert = !isOpen;
    document.body.classList.add("menu-open");
    mainContent.inert = true;

    const animation = mainNav.animate(
        [
            { clipPath: currentClip },
            { clipPath: isOpen ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)" }
        ],
        { duration: 620, easing: "cubic-bezier(0.5, 0, 0.18, 1)", fill: "both" }
    );
    menuAnimation = animation;
    animation.onfinish = () => {
        if (menuAnimation !== animation) return;
        mainNav.classList.toggle("is-open", isOpen);
        mainNav.classList.remove("is-closing");
        document.body.classList.toggle("menu-open", isOpen);
        mainContent.inert = isOpen;
        animation.cancel();
        menuAnimation = null;
    };
}

menuToggle.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
});

mainNav.addEventListener("click", (event) => {
    if (mobileLayout.matches && event.target.closest("button")) {
        setMenuOpen(false, true);
    }
});

document.addEventListener("keydown", (event) => {
    if (menuToggle.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") setMenuOpen(false, true);
    if (event.key === "Tab") {
        const lastButton = mainNav.querySelector("button:last-child");
        if (event.shiftKey && document.activeElement === menuToggle) {
            event.preventDefault();
            lastButton.focus();
        } else if (!event.shiftKey && document.activeElement === lastButton) {
            event.preventDefault();
            menuToggle.focus();
        }
    }
});

mobileLayout.addEventListener("change", () => {
    const focusWasInMenu = mainNav.contains(document.activeElement);
    setMenuOpen(false, mobileLayout.matches && focusWasInMenu);
});

const projectsOverview = document.getElementById("projects-overview");
const projectCards = document.querySelectorAll(".project-card");
const projectDetails = document.querySelectorAll(".project-detail");

projectCards.forEach((card) => {
    card.addEventListener("click", () => {
        const detail = document.getElementById(card.getAttribute("aria-controls"));
        projectsOverview.hidden = true;
        projectDetails.forEach((project) => { project.hidden = project !== detail; });
        window.scrollTo(0, 0);
        detail.querySelector("h1").focus({ preventScroll: true });
    });
});

document.querySelectorAll(".project-detail .project-back").forEach((button) => {
    button.addEventListener("click", () => {
        const detail = button.closest(".project-detail");
        detail.querySelectorAll("video").forEach((video) => video.pause());
        detail.hidden = true;
        projectsOverview.hidden = false;
        window.scrollTo(0, 0);
        const card = [...projectCards].find((item) => item.getAttribute("aria-controls") === detail.id);
        card?.focus({ preventScroll: true });
    });
});

const galleryViewer = document.getElementById("gallery-viewer");
const galleryFullImage = document.getElementById("gallery-full-image");

// La delega gestisce anche le immagini di Lab create dopo il caricamento della pagina.
document.addEventListener("click", (event) => {
    const button = event.target.closest(".gallery-item");
    if (!button) return;
    const image = button.querySelector("img");
    if (!image) return;
    galleryFullImage.src = image.currentSrc || image.src;
    galleryFullImage.alt = image.alt;
    document.querySelectorAll("main video").forEach((video) => video.pause());
    galleryViewer.showModal();
    document.body.classList.add("gallery-open");
});

galleryViewer.querySelector(".gallery-close").addEventListener("click", () => galleryViewer.close());
galleryViewer.addEventListener("close", () => document.body.classList.remove("gallery-open"));
galleryViewer.addEventListener("click", (event) => {
    if (event.target !== galleryViewer) return;
    const bounds = galleryViewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
        galleryViewer.close();
    }
});
