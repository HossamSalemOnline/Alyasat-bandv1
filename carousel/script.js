const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const heroVideo = document.querySelector(".hero__video");
const heroSoundToggle = document.querySelector("#hero-sound-toggle");
const featureVideoOpen = document.querySelector("#feature-video-open");
const featureVideoModal = document.querySelector("#feature-video-modal");
const featureVideoPlayer = document.querySelector("#feature-video-player");
const featureVideoCloseButtons = document.querySelectorAll("[data-feature-video-close]");
const galleryTabs = document.querySelectorAll(".gallery-tab");
const galleryPanels = document.querySelectorAll(".gallery-panel");
const galleryTracks = document.querySelectorAll(".gallery-track");
const audioPlayers = document.querySelectorAll("audio");
const audioButtons = document.querySelectorAll(".gallery-audio-button");

const carouselState = new Map();

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const updateHeroSoundToggle = () => {
  if (!heroVideo || !heroSoundToggle) return;

  const isMuted = heroVideo.muted;
  heroSoundToggle.classList.toggle("is-muted", isMuted);
  heroSoundToggle.classList.toggle("is-unmuted", !isMuted);
  heroSoundToggle.setAttribute("aria-label", isMuted ? "تشغيل الصوت" : "كتم الصوت");
  heroSoundToggle.setAttribute("aria-pressed", String(!isMuted));
};

const openFeatureVideoModal = async () => {
  if (!featureVideoModal || !featureVideoPlayer) return;

  featureVideoModal.hidden = false;
  featureVideoModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-modal-open");

  if (featureVideoOpen) {
    featureVideoOpen.setAttribute("aria-expanded", "true");
  }

  if (heroVideo) {
    heroVideo.pause();
    featureVideoPlayer.currentTime = Number.isFinite(heroVideo.currentTime) ? heroVideo.currentTime : 0;
  }

  try {
    await featureVideoPlayer.play();
  } catch (error) {
    featureVideoPlayer.pause();
  }
};

const closeFeatureVideoModal = () => {
  if (!featureVideoModal || !featureVideoPlayer) return;

  featureVideoPlayer.pause();
  featureVideoModal.hidden = true;
  featureVideoModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("is-modal-open");

  if (featureVideoOpen) {
    featureVideoOpen.setAttribute("aria-expanded", "false");
  }

  if (heroVideo) {
    heroVideo.play().catch(() => {});
  }
};

if (heroVideo && heroSoundToggle) {
  updateHeroSoundToggle();

  heroSoundToggle.addEventListener("click", async () => {
    heroVideo.muted = !heroVideo.muted;

    if (heroVideo.paused) {
      try {
        await heroVideo.play();
      } catch (error) {
        heroVideo.muted = true;
      }
    }

    updateHeroSoundToggle();
  });
}

if (featureVideoOpen && featureVideoModal && featureVideoPlayer) {
  featureVideoOpen.addEventListener("click", () => {
    openFeatureVideoModal();
  });

  featureVideoCloseButtons.forEach((button) => {
    button.addEventListener("click", () => {
      closeFeatureVideoModal();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !featureVideoModal.hidden) {
      closeFeatureVideoModal();
    }
  });
}

const pauseAllAudio = (exceptId) => {
  audioPlayers.forEach((player) => {
    if (player.id !== exceptId) {
      player.pause();
      player.currentTime = 0;
    }
  });
};

const updateAudioButton = (audio) => {
  const button = document.querySelector(`[data-audio-target="${audio.id}"]`);

  if (!button) return;

  const isPlaying = !audio.paused;
  button.classList.toggle("is-playing", isPlaying);
  button.textContent = isPlaying ? "إيقاف المقطع" : "استمع الآن";
};

audioButtons.forEach((button) => {
  const audio = document.getElementById(button.dataset.audioTarget);

  if (!audio) return;

  button.addEventListener("click", async () => {
    if (audio.paused) {
      pauseAllAudio(audio.id);

      try {
        await audio.play();
      } catch (error) {
        audio.pause();
      }
      return;
    }

    audio.pause();
    audio.currentTime = 0;
  });
});

audioPlayers.forEach((audio) => {
  audio.addEventListener("play", () => {
    pauseAllAudio(audio.id);
    updateAudioButton(audio);
  });

  audio.addEventListener("pause", () => {
    updateAudioButton(audio);
  });

  audio.addEventListener("ended", () => {
    updateAudioButton(audio);
  });
});

const syncCarousel = (trackId) => {
  const track = document.getElementById(trackId);

  if (!track) return;

  const viewport = track.closest(".gallery-viewport");
  const items = Array.from(track.children);
  const prevButton = document.querySelector(`[data-carousel-prev="${trackId}"]`);
  const nextButton = document.querySelector(`[data-carousel-next="${trackId}"]`);

  if (!viewport || !items.length) return;

  const currentState = carouselState.get(trackId) ?? { index: 0 };
  const item = items[0];
  const gap = Number.parseFloat(window.getComputedStyle(track).gap) || 0;
  const viewportWidth = viewport.clientWidth;
  const itemWidth = item.getBoundingClientRect().width;

  if (!viewportWidth || !itemWidth) {
    track.style.transform = "translate3d(0, 0, 0)";

    if (prevButton) prevButton.disabled = true;
    if (nextButton) nextButton.disabled = true;

    return;
  }

  const step = itemWidth + gap;
  const visibleItems = Math.max(1, Math.floor((viewportWidth + gap) / step));
  const maxIndex = Math.max(items.length - visibleItems, 0);
  const nextIndex = Math.min(currentState.index, maxIndex);
  const maxTranslate = Math.max(track.scrollWidth - viewportWidth, 0);
  const translate = Math.min(nextIndex * step, maxTranslate);

  track.style.transform = `translate3d(-${translate}px, 0, 0)`;
  carouselState.set(trackId, { index: nextIndex, maxIndex });

  if (prevButton) prevButton.disabled = nextIndex <= 0;
  if (nextButton) nextButton.disabled = nextIndex >= maxIndex;
};

const moveCarousel = (trackId, delta) => {
  const currentState = carouselState.get(trackId);

  if (!currentState) return;

  const nextIndex = Math.max(0, Math.min(currentState.index + delta, currentState.maxIndex));
  carouselState.set(trackId, { ...currentState, index: nextIndex });
  syncCarousel(trackId);
};

galleryTracks.forEach((track) => {
  carouselState.set(track.id, { index: 0, maxIndex: 0 });
});

document.querySelectorAll("[data-carousel-prev]").forEach((button) => {
  button.addEventListener("click", () => {
    moveCarousel(button.dataset.carouselPrev, -1);
  });
});

document.querySelectorAll("[data-carousel-next]").forEach((button) => {
  button.addEventListener("click", () => {
    moveCarousel(button.dataset.carouselNext, 1);
  });
});

const showGalleryPanel = (panelId) => {
  galleryTabs.forEach((tab) => {
    const isActive = tab.dataset.tabTarget === panelId;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  galleryPanels.forEach((panel) => {
    const isActive = panel.id === panelId;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });

  if (panelId !== "panel-music") {
    pauseAllAudio();
  }

  requestAnimationFrame(() => {
    document
      .querySelectorAll(`#${panelId} .gallery-track`)
      .forEach((track) => syncCarousel(track.id));
  });
};

if (galleryTabs.length && galleryPanels.length) {
  galleryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      showGalleryPanel(tab.dataset.tabTarget);
    });
  });
}

window.addEventListener("resize", () => {
  galleryTracks.forEach((track) => syncCarousel(track.id));
});

window.addEventListener("load", () => {
  galleryTracks.forEach((track) => syncCarousel(track.id));
});

galleryTracks.forEach((track) => syncCarousel(track.id));
