import {activateTab} from "./Navigation.js";

// Preloader
export function initPreloader() {
	function hidePreloader() {
		setTimeout(() => {
			const preloader = document.getElementById("page-preloader");
			if (preloader && !preloader.classList.contains("done")) {
				preloader.classList.add("done");
				document.body.style.overflowY = "visible";
				document.body.style.paddingRight = "0px";
			}
			const hash = location.hash.substring(1);
			if (hash) activateTab(hash);
		}, CONFIG.UI.PRELOADER_DELAY);
	}

	if (document.readyState === "complete") {
		hidePreloader();
	} else {
		window.addEventListener("load", hidePreloader);
	}
}
