export function activateTab(id) {
	document.querySelectorAll(".js-tab-trigger").forEach((el) => {
		el.classList.toggle("active", el.dataset.tab === id);
	});
	document.querySelectorAll(".js-tab-content").forEach((el) => {
		el.classList.toggle("active", el.dataset.tab === id);
	});
	const url = new URL(window.location);
	url.hash = id;
	history.replaceState(null, null, url.toString());
}

// Mobile navigation shares the desktop lists, including dynamically loaded skills.
function initMobileMenu(menu, skills) {
	const mobile = window.matchMedia(`(max-width: ${CONFIG.UI.MOBILE_BREAKPOINT}px)`);
	const bar = document.createElement("div");
	bar.className = "mobile-menu";
	const panels = new Map();
	function addPanel(label, panel) {
		const button = document.createElement("button");
		button.type = "button";
		button.textContent = label;
		button.setAttribute("aria-expanded", "false");
		button.addEventListener("click", () => toggle(panel.classList.contains("mobile-open") ? null : panel));
		bar.append(button);
		panels.set(panel, button);
	}
	function toggle(active) {
		for (const [panel, button] of panels) {
			panel.classList.toggle("mobile-open", panel === active);
			button.setAttribute("aria-expanded", String(panel === active));
		}
	}
	addPanel("Профессии", menu);
	if (skills) addPanel("Умения", skills);
	function sync() {
		toggle(null);
		if (mobile.matches) menu.prepend(bar);
		else bar.remove();
	}
	sync();
	mobile.addEventListener("change", sync);
	document.addEventListener("click", (event) => {
		if (!mobile.matches || bar.contains(event.target)) return;
		if (event.target.closest("a") || (!menu.contains(event.target) && !skills?.contains(event.target))) toggle(null);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !mobile.matches) return;
		bar.querySelector('[aria-expanded="true"]')?.focus();
		toggle(null);
	});
}

export function initNavigation() {
	const jsFadeToggle = (el, duration = 300) => {
		if (window.getComputedStyle(el).display === "none") {
			el.style.display = "block";
			el.animate([{opacity: 0}, {opacity: 1}], {duration: duration, fill: "forwards"});
		} else {
			const animation = el.animate([{opacity: 1}, {opacity: 0}], {duration: duration, fill: "forwards"});
			animation.onfinish = () => (el.style.display = "none");
		}
	};
	const jsFadeIn = (el, duration = 300) => {
		if (window.getComputedStyle(el).display !== "none") return;

		el.style.display = "block";
		el.animate([{opacity: 0}, {opacity: 1}], {duration: duration, fill: "forwards"});
	};
	const jsFadeOut = (el, duration = 300) => {
		if (window.getComputedStyle(el).display === "none") return;

		const animation = el.animate([{opacity: 1}, {opacity: 0}], {duration: duration, fill: "forwards"});
		animation.onfinish = () => (el.style.display = "none");
	};

	const currentPath = window.location.pathname.split("/").pop().replace(".html", "") || "index";
	document.querySelectorAll(".btn_gs_menu").forEach((btn) => {
		const href = btn.getAttribute("href");
		if (!href) return;
		const cleanHref = href.replace(".html", "");
		if (currentPath === cleanHref) {
			btn.classList.add("active");
			btn.addEventListener("click", (e) => e.preventDefault());
		}
	});

	const navFloatingIcon = document.querySelector(".nav_floating_icon");
	const navFloatingList = document.querySelector(".nav_floating_list");

	if (navFloatingIcon && navFloatingList) {
		navFloatingIcon.addEventListener("click", () => {
			jsFadeToggle(navFloatingList, 250);
		});
	}

	const topBtn = document.querySelector(".nome_app_top");
	const searchBtn = document.getElementById("floatingSearchBtn");

	window.addEventListener("scroll", () => {
		const showTop = window.scrollY >= 200;
		if (topBtn) {
			if (showTop) {
				jsFadeIn(topBtn, 250);
			} else {
				jsFadeOut(topBtn, 250);
			}
		}
		if (searchBtn) searchBtn.classList.toggle("move-up", showTop);
	});

	if (topBtn) {
		topBtn.addEventListener("click", (e) => {
			e.preventDefault();
			window.scrollTo({top: 0, behavior: "smooth"});
		});
	}

	// Tabs
	document.querySelectorAll(".js-tab-trigger").forEach((trigger) => {
		trigger.addEventListener("click", function (e) {
			e.preventDefault();
			activateTab(this.dataset.tab);
		});
	});

	// Dynamic Job Menu
	const menuContainer = document.querySelector("[data-menu-type]");

	if (menuContainer) {
		initMobileMenu(menuContainer, navFloatingList);
		const menuType = menuContainer.dataset.menuType;
		if (menuType === "MenuDoWDoM" || menuType === "MenuDoHDoL") {
			fetch(dbUrl(CONFIG.DB.MENU))
				.then((res) => res.json())
				.then((menuData) => {
					let menuArray = menuData[menuType];
					if (!menuArray) return console.error(`Меню для типа "${menuType}" не найдено.`);
					if (menuData.Links && Array.isArray(menuData.Links)) menuArray = [...menuArray, ...menuData.Links];

					let menuHTML = `<ul class="jobguide_menu_list">`;
					menuArray.forEach((category) => {
						menuHTML += `
											<li class="jobguide_menu_list">
											<span class="job_name_menu">${category.name}</span>
											<ul class="jobguide_sub_menu">
                        `;
						category.jobs.forEach((job) => {
							menuHTML += `<li${job.hidden ? " hidden" : ""}><a href="${job.link}"><p>${job.name}</p></a></li>`;
						});
						menuHTML += `</ul></li>`;
					});
					menuHTML += `</ul>`;

					menuContainer.insertAdjacentHTML("beforeend", menuHTML);
				})
				.catch(() => console.error("Ошибка: Menu.json не был загружен."));
		}
	}
}

// Gold Saucer Menu
export function initGSMenu() {
	const mahjongMenu = document.querySelector(".gs_menu_nav");
	if (!mahjongMenu) return;

	const categories = document.querySelectorAll(".gs_menu_nav_category");
	const contentBlocks = document.querySelectorAll(".gs_wrapper_nav");
	const anchorLinks = document.querySelectorAll(".gs_menu_nav_anchor a");

	function activateMenuAndTab(categoryElement, tabId) {
		categories.forEach((c) => c.classList.remove("active"));
		document.querySelectorAll(".gs_menu_nav_sub").forEach((sub) => sub.classList.remove("open"));

		if (categoryElement) {
			categoryElement.classList.add("active");
			const subMenu = categoryElement.nextElementSibling;
			if (subMenu && subMenu.classList.contains("gs_menu_nav_sub")) {
				subMenu.classList.add("open");
			}
		}

		if (tabId) {
			const targetBlock = document.getElementById(tabId);
			if (targetBlock) {
				contentBlocks.forEach((b) => b.classList.remove("active"));
				targetBlock.classList.add("active");
			}
		}
	}

	categories.forEach((category) => {
		category.addEventListener("click", () => {
			const targetId = category.getAttribute("data-target");
			const subMenu = category.nextElementSibling;

			if (category.classList.contains("active")) {
				if (subMenu && subMenu.classList.contains("gs_menu_nav_sub")) {
					subMenu.classList.toggle("open");
				}
			} else {
				activateMenuAndTab(category, targetId);
			}
		});
	});

	document.addEventListener("click", (e) => {
		const link = e.target.closest("a");
		if (!link) return;

		const href = link.getAttribute("href");

		if (href && href.startsWith("#") && href.length > 1) {
			const targetElement = document.querySelector(href);

			if (targetElement) {
				e.preventDefault();

				const parentTab = targetElement.closest(".gs_wrapper_nav");

				if (parentTab) {
					if (!parentTab.classList.contains("active")) {
						const category = document.querySelector(`.gs_menu_nav_category[data-target="${parentTab.id}"]`);
						activateMenuAndTab(category, parentTab.id);
					}

					targetElement.scrollIntoView({behavior: "smooth"});

					anchorLinks.forEach((l) => l.classList.remove("active"));
					if (link.closest(".gs_menu_nav_anchor")) {
						link.classList.add("active");
					}
				}
			}
		}
	});
}

// Сlick Link
document.addEventListener("click", function (e) {
	const link = e.target.closest("a[href*='#']:not([href='#'])");
	if (!link) return;

	const href = link.getAttribute("href");
	const targetElement = document.querySelector(href);

	if (targetElement) {
		e.preventDefault();
		const targetPos = targetElement.getBoundingClientRect().top + window.scrollY - CONFIG.UI.SCROLL_OFFSET;
		window.scrollTo({top: targetPos, behavior: "smooth"});
	}
});
