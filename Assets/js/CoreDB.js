const DB_VERSION = "14.12.2026";
const CDN_URL = "https://cdn.ff14jobguide.ru";

const ROLE_ACTIONS = "/DB/RoleActions.json";
const CRAFT_FILES = ["/DB/Craft.json"];
const GATHERING_FILES = ["/DB/Gathering.json"];

const JOB_DB_FILES = {
	PLD: ["/DB/Tank/Paladin.json", ROLE_ACTIONS],
	WAR: ["/DB/Tank/Warrior.json", ROLE_ACTIONS],
	DRK: ["/DB/Tank/DarkKnight.json", ROLE_ACTIONS],
	GNB: ["/DB/Tank/Gunbreaker.json", ROLE_ACTIONS],

	WHM: ["/DB/Healer/WhiteMage.json", ROLE_ACTIONS],
	SCH: ["/DB/Healer/Scholar.json", ROLE_ACTIONS],
	AST: ["/DB/Healer/Astrologian.json", ROLE_ACTIONS],
	SGE: ["/DB/Healer/Sage.json", ROLE_ACTIONS],

	MNK: ["/DB/MeleeDPS/Monk.json", ROLE_ACTIONS],
	DRG: ["/DB/MeleeDPS/Dragoon.json", ROLE_ACTIONS],
	NIN: ["/DB/MeleeDPS/Ninja.json", ROLE_ACTIONS],
	SAM: ["/DB/MeleeDPS/Samurai.json", ROLE_ACTIONS],
	RPR: ["/DB/MeleeDPS/Reaper.json", ROLE_ACTIONS],
	VPR: ["/DB/MeleeDPS/Viper.json", ROLE_ACTIONS],

	BRD: ["/DB/PhysicalDPS/Bard.json", ROLE_ACTIONS],
	MCH: ["/DB/PhysicalDPS/Machinist.json", ROLE_ACTIONS],
	DNC: ["/DB/PhysicalDPS/Dancer.json", ROLE_ACTIONS],

	BLM: ["/DB/MagicalDPS/BlackMage.json", ROLE_ACTIONS],
	SMN: ["/DB/MagicalDPS/Summoner.json", ROLE_ACTIONS],
	RDM: ["/DB/MagicalDPS/RedMage.json", ROLE_ACTIONS],
	PCT: ["/DB/MagicalDPS/Pictomancer.json", ROLE_ACTIONS],

	BLU: ["/DB/LimitedJob/BlueMage.json", ROLE_ACTIONS],
	BST: ["/DB/LimitedJob/Beastmaster.json"],

	ALC: CRAFT_FILES,
	ARM: CRAFT_FILES,
	BSM: CRAFT_FILES,
	CRP: CRAFT_FILES,
	CUL: CRAFT_FILES,
	GSM: CRAFT_FILES,
	LTW: CRAFT_FILES,
	WVR: CRAFT_FILES,

	BTN: GATHERING_FILES,
	MIN: GATHERING_FILES,

	FSH: ["/DB/Fisher.json"],
};

const SKILL_RENDERERS = {
	"db-skill": renderSkill,
	"db-skill-passive": renderSkill,
	"db-skill-pvp": renderSkill,
	"db-role-action": renderSkill,
	"db-role-traits": renderSkill,
	"db-pvp-actions": renderSkill,
	"db-skill-limited": renderSkill,
	"db-skill-craft": renderSkillCraft,
	"db-craft-passive": renderSkillCraft,
	"db-skill-gathering": renderSkillCraft,
	"db-gathering-passive": renderSkillCraft,
};

async function loadJSON(path) {
	const response = await fetch(path);
	if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
	return response.json();
}

async function loadDatabase(files, version) {
	const sources = await Promise.all(
		files.map(async (file) => {
			try {
				return await loadJSON(`${file}?v=${version}`);
			} catch (error) {
				console.error(`Не удалось загрузить файл: ${file}`, error);
				return {};
			}
		})
	);
	return Object.assign({}, ...sources);
}

async function loadUpdateFlags(job) {
	try {
		const data = await loadJSON(`${CDN_URL}/data/UpdateFlags.json?v=${Date.now()}`);
		return data.flags?.[job] ?? {};
	} catch (error) {
		console.debug("Не удалось загрузить флаги обновлений", error);
		return {};
	}
}

function renderRows(db) {
	const registry = new Map();
	const attributes = Object.keys(SKILL_RENDERERS);
	const selector = attributes.map((attr) => `tr[${attr}]`).join(",");
	for (const row of document.querySelectorAll(selector)) {
		const attr = attributes.find((name) => row.hasAttribute(name));
		const key = row.getAttribute(attr);
		const skill = getDatabaseValue(key, db);
		if (!skill) {
			console.warn(`${attr} "${key}" не найден в базе`);
			continue;
		}

		row.innerHTML = SKILL_RENDERERS[attr](skill);
		if (registry.has(key)) console.warn(`Повторный ключ умения: ${key}`);
		registry.set(key, {row, skill});
	}
	return registry;
}

function applyUpdates(registry, flags) {
	for (const [key, {row}] of registry) {
		if (flags[key] === true) row.classList.add("skill_update");
	}
	for (const el of document.querySelectorAll("[db-value]")) {
		const value = flags[el.getAttribute("db-value")];
		if (typeof value === "string" && value) el.textContent = value;
	}
}

async function initJobPage(files, job) {
	const flags = loadUpdateFlags(job);
	const menu = document.querySelector(".nav_floating_list_wrapper");
	const config = menu && loadJSON(`/DB/SkillMenu.json?v=${DB_VERSION}`).catch((error) => {
		console.error("Не удалось загрузить меню умений", error);
		menu.textContent = "Меню умений недоступно. Умения можно посмотреть в таблице.";
	});
	const db = await loadDatabase(files, DB_VERSION);
	const registry = renderRows(db);
	const combo = document.querySelector("[data-combo]");
	if (combo && typeof loadCombos === "function") loadCombos(combo, registry);

	for (const el of document.querySelectorAll("[db-value]")) {
		const value = getDatabaseValue(el.getAttribute("db-value"), db);
		if (value != null) el.textContent = value;
	}
	handleUrlScroll(registry);
	const updates = flags.then((data) => {
		applyUpdates(registry, data);
		return data;
	});
	const tabs = await config;
	if (!tabs) return updates;
	renderJobMenu(menu, tabs, registry);
	const data = await updates;
	for (const link of menu.querySelectorAll("[db-skill-menu]")) {
		if (data[link.getAttribute("db-skill-menu")] === true) link.classList.add("menu_update");
	}
}

document.addEventListener("DOMContentLoaded", () => {
	const job = document.body.id;
	if (JOB_DB_FILES[job]) initJobPage(JOB_DB_FILES[job], job);
});

function getIconUrl(iconPath) {
	if (!iconPath) return "";
	if (iconPath.startsWith("/") || iconPath.startsWith("http")) {
		return iconPath;
	}
	return `${CDN_URL}/data/icons/${iconPath}`;
}

function renderCost(cost) {
	if (!cost) return "";
	const empty = /^[-–—]$/.test(String(cost).trim());
	return `<td class="cost${empty ? " cost-empty" : ""}">${cost}</td>`;
}

function renderSkill(skill) {
	const iconPath = getIconUrl(skill.skill_icon);
	let html = `
      <td class="skill">
         <div class="skill_wrapper">
            <div class="skill_wrapper_icon">
              <div class="job_skill_icon">
                 <img src="${iconPath}">
              </div>
            </div>
            <p><strong>${skill.name ?? ""}</strong>
				${skill.number ? `<br/><strong class="blu_number">Номер # ${skill.number}</strong>` : ""}
				${skill.eorzeadb ? `<br/><a class="eorzeadb_link class_quest" href="${skill.eorzeadb}">Задание на получение</a>` : ""}</p>
         </div>
      </td>`;

	if (skill.job_icon || skill.job_class_01 || skill.job_class_02 || skill.job_class_03 || skill.level) {
		html += `<td class="jobclass">
            <div class="jobclass_wrapper">
                <div class="jobclass_wrapper_icon">`;
		if (skill.job_icon) html += `<img src="/Assets/images/DoWDoM/Job/${skill.job_icon}.png">`;
		if (skill.job_class_01) html += `<img src="/Assets/images/main/${skill.job_class_01}.png">`;
		if (skill.job_class_02) html += `<img src="/Assets/images/main/${skill.job_class_02}.png">`;
		if (skill.job_class_03) html += `<img src="/Assets/images/main/${skill.job_class_03}.png">`;
		html += `</div>`;
		if (skill.level) html += `<p>Ур. ${skill.level}</p>`;
		html += `</div></td>`;
	}

	if (skill.requires) html += `<td class="requires">${skill.requires}</td>`;
	if (skill.classification) html += `<td class="classification">${skill.classification}</td>`;
	if (skill.cast) html += `<td class="cast">${skill.cast}</td>`;
	if (skill.recast) html += `<td class="recast">${skill.recast}</td>`;
	html += renderCost(skill.cost);

	if (skill.range || skill.radius || skill.radius_img) {
		html += `<td class="distant_range">
            <div class="range">
                <img src="/Assets/images/main/Range.png">
                <p>${skill.range ?? ""}</p>
            </div>
            <div class="radius">
                <img src="/Assets/images/DoWDoM/Radius/${skill.radius_img ?? "None"}.png">
                <p>${skill.radius ?? ""}</p>
            </div>
        </td>`;
	}

	if (skill.content) html += `<td class="content">${skill.content}</td>`;

	return html;
}

function renderSkillCraft(skill) {
	const jobName = document.body.id;
	let skillIcon = skill.skill_icon;
	let skillName = skill.name;
	let eorzeadb = skill.eorzeadb;
	let skillContent = skill.content;

	if (typeof skillIcon !== "string") skillIcon = skillIcon?.[jobName] ?? "";
	if (typeof skillName !== "string") skillName = skillName?.[jobName] ?? "";
	if (typeof eorzeadb !== "string") eorzeadb = eorzeadb?.[jobName] ?? "";
	if (typeof skillContent !== "string") skillContent = skillContent?.[jobName] ?? "";

	const eorzeadbLink = eorzeadb ? `<br/><a class="eorzeadb_link class_quest" href="${eorzeadb}">Задание на получение</a>` : "";
	const classification = skill.classification ? `<td class="classification">${skill.classification}</td>` : "";
	const recast = skill.recast ? `<td class="recast">${skill.recast}</td>` : "";
	const cost = renderCost(skill.cost);

	let html = `
        <td class="skill">
            <div class="skill_wrapper">
                <div class="skill_wrapper_icon">
                    <div class="guide-skill_icon">
                        <img src="${skillIcon}"/>
                    </div>
                </div>
                <p>
                    <strong>${skillName}</strong>
                    ${eorzeadbLink}
                </p>
            </div>
        </td>
        <td class="jobclass">
            <div class="jobclass_wrapper">
                <div class="jobclass_wrapper_icon">
                    <img src="/Assets/images/DoWDoM/Job/${jobName}.png"/>
                </div>
                <p>Ур. ${skill.level}</p>
            </div>
        </td>
        ${classification}
        ${recast}
        ${cost}
        <td class="content">${skillContent}</td>
    `;

	return html;
}

function renderSkillMenu(skill) {
	return `<p title="${skill.name ?? ""}"></p><img src="${getIconUrl(skill.skill_icon)}">`;
}

function getDatabaseValue(key, db) {
	return key.split(".").reduce((value, part) => value?.[part], db);
}

function handleUrlScroll(registry) {
	const encoded = new URLSearchParams(window.location.search).get("skill");
	if (!encoded) return;

	let key;
	try {
		const bytes = Uint8Array.from(atob(encoded.replaceAll(" ", "+")), (char) => char.charCodeAt(0));
		key = new TextDecoder().decode(bytes);
	} catch (error) {
		console.warn("Ошибка декодирования skill", error);
		return;
	}

	const entry = registry.get(key);
	if (!entry) {
		console.warn("Умение не найдено на странице:", key);
		return;
	}

	const tab = entry.row.closest(".js-tab-content")?.dataset.tab;
	if (tab) window.activateTab?.(tab);
	requestAnimationFrame(() => {
		const top = entry.row.getBoundingClientRect().top + window.scrollY - 48;
		window.scrollTo({top, behavior: "smooth"});
	});
}

function renderJobMenu(wrapper, config, registry) {
	const groups = new Map();
	for (const [key, {row, skill}] of registry) {
		const group = key.match(/^(.+) \d+$/)?.[1];
		if (!group || !row.id) continue;
		if (!groups.has(group)) groups.set(group, []);
		groups.get(group).push(`<li><a href="#${row.id}" class="job_skill_icon" db-skill-menu="${key}">${renderSkillMenu(skill)}</a></li>`);
	}

	const job = document.body.id;
	let html = "";
	for (const trigger of document.querySelectorAll(".job_tab .js-tab-trigger[data-tab]")) {
		const tab = trigger.dataset.tab;
		const sections = config[tab];
		if (!Array.isArray(sections)) continue;
		const active = trigger.classList.contains("active") ? " active" : "";
		html += `<div class="js-tab-content${active}" data-tab="${tab}">`;
		for (const section of sections) {
			if (section.job && section.job !== job) continue;
			if (!document.getElementById(section.anchor)) continue;
			const label = section.labels?.[job] ?? section.label;
			html += `<h2 class="job_nav_title"><a href="#${section.anchor}">${label}</a></h2>`;
			const links = groups.get(section.skills);
			if (links) html += `<ul class="clearfix">${links.join("")}</ul>`;
		}
		html += "</div>";
	}
	wrapper.innerHTML = html;
}
