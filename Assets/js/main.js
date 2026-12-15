import "./config.js";
import {activateTab, initNavigation, initGSMenu} from "./Modules/Navigation.js";
import {initMenuSearch} from "./Modules/Search.js";
import {initPreloader} from "./Modules/Preloader.js";
import {Snowfall} from "./Modules/Snowfall.js";

// CoreDB переключает вкладку при переходе по ссылке на умение.
window.activateTab = activateTab;

// Loader
document.addEventListener("DOMContentLoaded", () => {
	document.querySelectorAll("img[data-cdn-icon]").forEach((img) => {
		img.src = getIconUrl(img.dataset.cdnIcon);
	});
	initPreloader();
	initGlobal();
	initNavigation();
	initMenuSearch();
	initFooterOverlap();
	initDEBUG();
	initWARNING();
	initGSMenu();
	if (CONFIG.FEATURES.SNOWFALL) Snowfall();
});

function initGlobal() {
	fetch(`${dbUrl(CONFIG.DB.CHANGELOG)}?v=${Date.now()}`)
		.then((response) => response.json())
		.then((data) => {
			const latestPatch = data.at(-1);
			const linkUpdate = document.querySelector(".link_update");
			const patchInfo = document.getElementById("patch_info");

			if (linkUpdate) linkUpdate.insertAdjacentHTML("afterbegin", `Обновление: ${latestPatch.patch_date} | Патч: ${latestPatch.patch_version} `);
			if (patchInfo)
				patchInfo.insertAdjacentHTML(
					"afterbegin",
					`Все описания основаны на активных умениях и бонусах, полученных на 100 уровне.<br/>
                 Более подробную информацию об изменениях в активных и пассивных умениях можно найти 
                 в примечаниях к <a target="_blank" href="${latestPatch.patch_link}">патчноутам</a>.`
				);
		})
		.catch((err) => console.error("Ошибка загрузки changelog.json", err));

	const year = new Date().getFullYear();
	const footerInfo = document.querySelector(".footer_info");
	if (footerInfo) {
		footerInfo.innerHTML = `
			<span>FINAL FANTASY XIV © 2010–${year} SQUARE ENIX CO., LTD. All Rights Reserved.</span>
			<span>${CONFIG.SITE.NAME} © 2024–${year} · <a href="https://github.com/Murakumo-JP/FFXIVJobGuideRU/blob/main/LICENSE">MIT License and CC BY-NC-SA 4.0</a></span>
			<span>
				All images on the site are the property of SQUARE ENIX© and are used under the
				<a href="https://support.na.square-enix.com/rule.php?id=5382&tag=authc">Materials Usage License.</a>
			</span>
        `;
	}
}

// Footer Overlap
function initFooterOverlap() {
	const topButton = document.querySelector(".nome_app_top");
	const footer = document.querySelector(".footer_info");

	function preventFooterOverlap() {
		if (!footer) return;

		const footerRect = footer.getBoundingClientRect();
		const windowHeight = window.innerHeight;
		const moveUpButton = document.querySelector(".move-up");
		const topBtnBase = 20;
		const moveUpBase = 80;

		if (footerRect.top < windowHeight) {
			const overlap = windowHeight - footerRect.top;
			if (topButton) topButton.style.bottom = `${overlap + topBtnBase}px`;
			if (moveUpButton) moveUpButton.style.bottom = `${overlap + moveUpBase}px`;
		} else {
			if (topButton) topButton.style.bottom = "";
			if (moveUpButton) moveUpButton.style.bottom = "";
		}
	}

	window.addEventListener("scroll", preventFooterOverlap);
	window.addEventListener("resize", preventFooterOverlap);
}

// DEBUG
function initDEBUG() {
	if (!CONFIG.FEATURES.DEBUG) return;

	const fixSingleLink = (el) => {
		const href = el.getAttribute("href");
		if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#") || href.includes(".html") || href.endsWith("/")) return;

		const [urlPart, hashPart] = href.split("#");
		const [path, query] = urlPart.split("?");

		if (path && !path.endsWith(".html")) {
			el.setAttribute("href", `${path}.html${query ? "?" + query : ""}${hashPart ? "#" + hashPart : ""}`);
		}
	};

	document.querySelectorAll("a").forEach(fixSingleLink);

	const observer = new MutationObserver((mutations) => {
		mutations.forEach((mutation) =>
			mutation.addedNodes.forEach((node) => {
				if (node.nodeType === 1) {
					if (node.nodeName === "A") fixSingleLink(node);
					node.querySelectorAll("a").forEach(fixSingleLink);
				}
			})
		);
	});
	observer.observe(document.body, {childList: true, subtree: true});

	document.querySelectorAll("tr").forEach((row) => {
		const attrs = ["db-skill", "db-role-action", "db-skill-passive", "db-role-traits", "db-skill-pvp"];
		const titleText = attrs
			.map((attr) => row.getAttribute(attr))
			.filter(Boolean)
			.join(", ");
		if (titleText) row.setAttribute("title", titleText);
	});
}
// WARNING
function initWARNING() {
	if (!CONFIG.FEATURES.WARNING) return;
	const setCookie = (name, value, days) => {
		const date = new Date();
		date.setTime(date.getTime() + days * 86400000);
		document.cookie = `${name}=${value};expires=${date.toUTCString()};path=/`;
	};
	const getCookie = (name) =>
		document.cookie
			.split("; ")
			.find((c) => c.startsWith(`${name}=`))
			?.split("=")[1] || null;

	const showErrorInfo = (info) => {
		const warnHTML = `<div class="error_info" id="warnInfo"><h5>Важная информация!</h5><span id="closeInfo">✖</span><p>${info}</p></div>`;
		document.querySelectorAll(".job_skil_list, .warn_info").forEach((el) => el.insertAdjacentHTML("afterbegin", warnHTML));

		const warnInfoEl = document.getElementById("warnInfo");
		const closeInfoEl = document.getElementById("closeInfo");

		if (getCookie("warnInfoHidden") === "true" && warnInfoEl) warnInfoEl.classList.add("hidden");

		if (closeInfoEl && warnInfoEl) {
			closeInfoEl.addEventListener("click", () => {
				warnInfoEl.classList.add("hidden");
				setCookie("warnInfoHidden", "true", 7);
			});
		}
	};
	showErrorInfo("Error");
}
