const CONFIG = {
	SITE: {
		NAME: "FFXIV JobGuide RU",
		URL: location.origin,
		CDN: "https://cdn.ff14jobguide.ru",
	},
	VERSION: {
		DB: "14.12.2026",
	},
	DB: {
		ROOT: "/DB",
		MENU: "Menu.json",
		SKILL_MENU: "SkillMenu.json",
		CHANGELOG: "changelog.json",
		ROLE_ACTIONS: "RoleActions.json",
		COMBO: "Combo",
		HUD: "HUD",
	},
	CDN: {
		ICONS: "data/icons",
		SEARCH: "data/GlobalSearch.json",
		UPDATE_FLAGS: "data/UpdateFlags.json",
	},
	FEATURES: {
		DEBUG: true,
		WARNING: false,
		SNOWFALL: false,
		GLOBAL_SEARCH: true,
		UPDATE_FLAGS: true,
	},
	UI: {
		MOBILE_BREAKPOINT: 1023, // px
		SCROLL_OFFSET: 48, // px
		SEARCH_DELAY: 300, // мс
		PRELOADER_DELAY: 1200, // мс
	},
};

function dbUrl(...parts) {
	return [CONFIG.DB.ROOT.replace(/\/+$/, ""), ...parts].join("/");
}

function cdnUrl(...parts) {
	return [CONFIG.SITE.CDN.replace(/\/+$/, ""), ...parts].join("/");
}

function getIconUrl(iconPath) {
	if (!iconPath) return "";
	if (iconPath.startsWith("/") || /^https?:\/\//i.test(iconPath)) return iconPath;
	return cdnUrl(CONFIG.CDN.ICONS, iconPath);
}
