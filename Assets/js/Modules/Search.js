const lockScroll = () => document.body.classList.add("no-scroll");
const unlockScroll = () => document.body.classList.remove("no-scroll");

const safeBtoa = (str) => {
	const bytes = new TextEncoder().encode(str);
	let result = "";
	for (let i = 0; i < bytes.length; i++) {
		result += String.fromCharCode(bytes[i]);
	}
	return btoa(result);
};

const debounce = (fn, delay) => {
	let timer = null;
	return function (...args) {
		clearTimeout(timer);
		timer = setTimeout(() => fn.apply(this, args), delay);
	};
};

// Global Search + Local Search
export function initMenuSearch() {
	// Local Search
	const searchInput = document.getElementById("searchInput");
	if (searchInput) {
		searchInput.addEventListener("input", (e) => {
			const query = e.target.value.toLowerCase();
			document.querySelectorAll("tbody[data-search='true'] tr").forEach((row) => {
				const nameEl = row.querySelector(".skill p strong:not(.blu_number)");
				const numberEl = row.querySelector(".blu_number");

				const skillName = nameEl ? nameEl.textContent.toLowerCase() : "";
				const skillNumber = numberEl ? numberEl.textContent.toLowerCase() : "";

				row.style.display = skillName.includes(query) || skillNumber.includes(query) ? "" : "none";
			});
		});
	}
	// Global Search
	if (!CONFIG.FEATURES.GLOBAL_SEARCH) {
		document.getElementById("search")?.closest(".search-container")?.remove();
		document.getElementById("floatingSearchBtn")?.remove();
		return;
	}
	let flatSkillsData = [];
	let searchDataPromise = null;

	const loadSearchData = () => {
		if (!searchDataPromise) {
			searchDataPromise = fetch(`${cdnUrl(CONFIG.CDN.SEARCH)}?v=${Date.now()}`)
				.then((res) => {
					if (!res.ok) throw new Error(`HTTP ${res.status}`);
					return res.json();
				})
				.then((data) => {
					flatSkillsData = data.flatMap((job) =>
						job.skills.map((skill) => ({
							...skill,
							_search: skill.skill.toLowerCase(),
							jobName: job.job,
							jobPage: job.page_job,
						}))
					);
				})
				.catch((err) => {
					searchDataPromise = null;
					console.error("Ошибка загрузки поиска", err);
				});
		}
		return searchDataPromise;
	};

	const createItemHTML = (skill) => {
		const encodedSkill = encodeURIComponent(safeBtoa(skill["db-skill"]));
		const pageUrl = `/Page/${skill.jobPage}?skill=${encodedSkill}`;
		const fullUrl = new URL(pageUrl, CONFIG.SITE.URL).href;

		return `
            <li>
					<a class="copy-link" data-url="${fullUrl}"><img src="/Assets/images/svg/link.svg"></a>
							<a href="${pageUrl}" db-skill="${skill["db-skill"]}">
							<div class="icon_search"><img src="${getIconUrl(skill.icon)}" alt="${skill.skill}" class="skill-icon"></div>
							<div>${skill.skill} <span>[${skill.jobName}: ${skill.level}]</span></div>
					</a>
            </li>
			`;
	};

	const doSearch = (inputEl, listEl) => {
		const value = inputEl.value.trim().toLowerCase();
		listEl.innerHTML = "";

		if (!value || !flatSkillsData.length) {
			listEl.style.display = "none";
			return;
		}

		const results = flatSkillsData.filter((skill) => skill._search.includes(value));

		if (results.length === 0) {
			listEl.innerHTML = "<li>Ничего не найдено</li>";
			listEl.style.display = "block";
			return;
		}

		listEl.innerHTML = results.map(createItemHTML).join("");
		listEl.style.display = "block";
	};

	const initGlobalSearch = (inputSelector, resultSelector) => {
		const inputEl = document.querySelector(inputSelector);
		const listEl = document.querySelector(resultSelector);
		if (inputEl && listEl) {
			inputEl.addEventListener("focus", loadSearchData);
			inputEl.addEventListener(
				"input",
				debounce(async () => {
					await loadSearchData();
					if (searchDataPromise) doSearch(inputEl, listEl);
					else {
						listEl.innerHTML = "<li>Не удалось загрузить поиск. Повторите ввод.</li>";
						listEl.style.display = "block";
					}
				}, CONFIG.UI.SEARCH_DELAY)
			);
		}
	};

	const floatingSearchBtn = document.getElementById("floatingSearchBtn");
	if (floatingSearchBtn) {
		const popupHTML = `
         <div id="searchPopup" class="search-popup-overlay" style="display: none;">
				<div class="search-popup-container">
						<button class="search-popup-close" id="closeSearchPopup" aria-label="Закрыть поиск">&times;</button>
						<div class="search-container">
                     <h2><img src="/Assets/images/main/Search.png">Поиск по умениям</h2>
                     <div class="search_block">
								<input type="text" id="searchPopupInput" placeholder="Введите название умения..." class="search-input">
								<ul id="searchPopupResults" class="search-results"></ul>
                     </div>
						</div>
				</div>
         </div>`;
		floatingSearchBtn.insertAdjacentHTML("afterend", popupHTML);

		const popup = document.getElementById("searchPopup");
		const input = document.getElementById("searchPopupInput");
		const results = document.getElementById("searchPopupResults");
		const closeSearchPopup = document.getElementById("closeSearchPopup");

		const closePopup = () => {
			popup.style.display = "none";
			input.value = "";
			results.innerHTML = "";
			results.style.display = "none";
			unlockScroll();
		};

		floatingSearchBtn.addEventListener("click", (e) => {
			e.preventDefault();
			lockScroll();
			popup.style.display = "flex";
			input.focus();
		});

		if (closeSearchPopup) closeSearchPopup.addEventListener("click", closePopup);

		popup.addEventListener("click", function (e) {
			if (e.target === this) closePopup();
		});

		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && popup.style.display !== "none") closePopup();
		});

		initGlobalSearch("#searchPopupInput", "#searchPopupResults");
	}

	document.addEventListener("click", (e) => {
		const copyBtn = e.target.closest(".copy-link");
		if (copyBtn) {
			e.preventDefault();
			e.stopPropagation();
			navigator.clipboard.writeText(copyBtn.dataset.url).then(() => {
				const msg = document.createElement("span");
				msg.className = "copy-tooltip";
				msg.textContent = "Скопировано!";
				copyBtn.insertAdjacentElement("afterend", msg);

				// Аналог fadeOut и remove
				setTimeout(() => {
					msg.style.opacity = "0";
					msg.style.transition = "opacity 0.2s ease";
					setTimeout(() => msg.remove(), 200);
				}, 1000);
			});
		}
	});

	initGlobalSearch("#search", "#results");
}
