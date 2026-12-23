class ModernContent {
    async Initialize() {
        this.SetupIntroAnimations();
        this.SetupTechnologiesCarousels();
        this.SetupActiveContentTypeButton();

        return this;
    }

    SetupActiveContentTypeButton() {
        const ModernContent = document.querySelector("#ModernContent");
        const ActiveContentTypeButton = document.querySelector("#ActiveContentTypeButton");

        ActiveContentTypeButton.addEventListener("click", () => {
            ActiveContentType = 1 - ActiveContentType;
            ActiveContentTypeButton.textContent = ActiveContentType ? "›" : "‹";
            ModernContent.classList.toggle("Open", ActiveContentType === 0);
        });

        VerticalContentQuery.addEventListener("change", Event => {
            if (Event.matches && ActiveContentType === 1) {
                ActiveContentTypeButton.click();
            }
        });
    }

    SetupIntroAnimations() {
        const ModernContent = document.querySelector("#ModernContent");
        const ModernContentPosition = ModernContent.getBoundingClientRect().top - ModernContent.scrollTop;

        const IntroAnimationContainers = document.querySelectorAll("[intro-animation-container]");
        for (const IntroAnimationContainer of IntroAnimationContainers) {

            const IntroAnimationElements = Array.from(IntroAnimationContainer.children);
            for (const IntroAnimationElement of IntroAnimationElements) {
                const IntroElementPosition = IntroAnimationElement.getBoundingClientRect().top - ModernContentPosition;
                if (IntroAnimationElement.tagName === "BR" || IntroAnimationElement.hasAttribute("intro-animation-container")) {
                    continue;
                }

                IntroAnimationElement.style.animation = "IntroAnimation 0.65s both cubic-bezier(0.3, 1.0, 0.5, 1)";
                IntroAnimationElement.style.animationDelay = `${IntroElementPosition / ModernContent.scrollHeight * 1.0}s`;
                IntroAnimationElement.style.pointerEvents = "none";

                IntroAnimationElement.addEventListener("animationend", () => {
                    IntroAnimationElement.style.removeProperty("animation");
                    IntroAnimationElement.style.removeProperty("animation-delay");
                    IntroAnimationElement.style.removeProperty("pointer-events");
                }, { once: true });
            }
        }
    }

    SetupTechnologiesCarousels() {
        const TechnologiesCarousels = document.querySelectorAll(".TechnologiesCarousel");
        for (let TechnologiesCarousel of TechnologiesCarousels) {
            const TechnologiesContainer = TechnologiesCarousel.querySelector(".TechnologiesContainer");

            const TechnologiesElements = Array.from(TechnologiesContainer.children);
            for (let TechnologiesElement of TechnologiesElements) {
                const TechnologiesElementClone = TechnologiesElement.cloneNode(true);
                TechnologiesElementClone.setAttribute("aria-hidden", "true");
                TechnologiesContainer.append(TechnologiesElementClone);
            }

            const ScrollDuration = TechnologiesContainer.getBoundingClientRect().width /
                (TechnologiesCarousel.getBoundingClientRect().width *  0.15);
            TechnologiesContainer.style.setProperty("--scroll-duration", `${ScrollDuration}s`);
        }
    }
}
