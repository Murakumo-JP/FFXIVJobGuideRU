const JOBS = {
	PLD: {name: "Paladin", role: "Tank", roleActions: true, combo: true, hud: true},
	WAR: {name: "Warrior", role: "Tank", roleActions: true, combo: true, hud: true},
	DRK: {name: "DarkKnight", role: "Tank", roleActions: true, combo: true, hud: true},
	GNB: {name: "Gunbreaker", role: "Tank", roleActions: true, combo: true, hud: true},

	WHM: {name: "WhiteMage", role: "Healer", roleActions: true, hud: true},
	SCH: {name: "Scholar", role: "Healer", roleActions: true, hud: true},
	AST: {name: "Astrologian", role: "Healer", roleActions: true, hud: true},
	SGE: {name: "Sage", role: "Healer", roleActions: true, hud: true},

	MNK: {name: "Monk", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	DRG: {name: "Dragoon", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	NIN: {name: "Ninja", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	SAM: {name: "Samurai", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	RPR: {name: "Reaper", role: "MeleeDPS", roleActions: true, combo: true, hud: true},
	VPR: {name: "Viper", role: "MeleeDPS", roleActions: true, combo: true, hud: true},

	BRD: {name: "Bard", role: "PhysicalDPS", roleActions: true, hud: true},
	MCH: {name: "Machinist", role: "PhysicalDPS", roleActions: true, combo: true, hud: true},
	DNC: {name: "Dancer", role: "PhysicalDPS", roleActions: true, combo: true, hud: true},

	BLM: {name: "BlackMage", role: "MagicalDPS", roleActions: true, hud: true},
	SMN: {name: "Summoner", role: "MagicalDPS", roleActions: true, hud: true},
	RDM: {name: "RedMage", role: "MagicalDPS", roleActions: true, combo: true, hud: true},
	PCT: {name: "Pictomancer", role: "MagicalDPS", roleActions: true, hud: true},

	BLU: {name: "BlueMage", role: "LimitedJob", roleActions: true},
	BST: {name: "Beastmaster", role: "LimitedJob"},

	ALC: {name: "Alchemist", role: "Craft", shared: "Craft.json"},
	ARM: {name: "Armorer", role: "Craft", shared: "Craft.json"},
	BSM: {name: "Blacksmith", role: "Craft", shared: "Craft.json"},
	CRP: {name: "Carpenter", role: "Craft", shared: "Craft.json"},
	CUL: {name: "Culinarian", role: "Craft", shared: "Craft.json"},
	GSM: {name: "Goldsmith", role: "Craft", shared: "Craft.json"},
	LTW: {name: "Leatherworker", role: "Craft", shared: "Craft.json"},
	WVR: {name: "Weaver", role: "Craft", shared: "Craft.json"},

	BTN: {name: "Botanist", role: "Gathering", shared: "Gathering.json"},
	MIN: {name: "Miner", role: "Gathering", shared: "Gathering.json"},
	FSH: {name: "Fisher", role: "Gathering", shared: "Fisher.json"},
};

function getJob(code) {
	const info = JOBS[code];
	if (!info) return null;

	const file = info.name + ".json";
	const files = {
		skills: info.shared ? dbUrl(CONFIG.DB.SKILLS, info.shared) : dbUrl(CONFIG.DB.SKILLS, info.role, file),
		roleActions: info.roleActions ? dbUrl(CONFIG.DB.ROLE_ACTIONS) : null,
		combo: info.combo ? dbUrl(CONFIG.DB.COMBO, file) : null,
		hud: info.hud ? dbUrl(CONFIG.DB.HUD, file) : null,
	};
	return {code, name: info.name, role: info.role, files};
}

// Скрипт подключается в конце body или с defer. В редакторе профессия выбирается вручную.
const JOB = getJob(document.body.id);
