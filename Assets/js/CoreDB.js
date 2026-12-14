const DB_VERSION = "28.08.2026";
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

document.addEventListener("DOMContentLoaded", () => {
	const files = JOB_DB_FILES[document.body.id];
	if (files) CORE_DB_LOAD(files, DB_VERSION);
});

async function loadUpdateFlags() {
	try {
		const url = `${CDN_URL}/data/UpdateFlags.json`;
		const response = await fetch(`${url}?v=${Date.now()}`);
		const data = await response.json();
		return data.flags || {};
	} catch (error) {
		console.debug("Не удалось загрузить флаги обновлений");
		return {};
	}
}

async function CORE_DB_LOAD(fileNames, version = Date.now()) {
	const renderers = {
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
		"db-value": renderValue,
	};

	const DB = {};
	const updateFlagsPromise = loadUpdateFlags();

	await Promise.all(
		fileNames.map(async (file) => {
			const path = `${file}?v=${version}`;
			try {
				const res = await fetch(path);
				const data = await res.json();
				Object.assign(DB, data);
			} catch (e) {
				console.error(`Не удалось загрузить файл: ${path}`, e);
			}
		})
	);

	const updateFlags = await updateFlagsPromise;
	const currentJobCode = document.body.id;
	const jobData = updateFlags[currentJobCode] || {};

	const jobSkills = {};
	const jobUpdates = {};

	Object.entries(jobData).forEach(([key, value]) => {
		if (key.includes("Skill") || key.includes("Trait")) {
			jobSkills[key] = value;
		} else if (key.includes("Update")) {
			jobUpdates[key] = value;
		}
	});

	renderJobMenu(DB, jobSkills);

	Object.keys(renderers).forEach((attr) => {
		document.querySelectorAll(`[${attr}]`).forEach((el) => {
			const key = el.getAttribute(attr);

			if (attr === "db-value") {
				if (jobUpdates[key]) {
					el.textContent = jobUpdates[key];
					return;
				}

				const value = getValueRecursive(key, DB);
				if (typeof value === "undefined") {
					console.error(`db-value "${key}" не найден в базе`);
					return;
				}

				el.textContent = renderValue(value);
				return;
			}

			const value = getValueRecursive(key, DB);
			if (typeof value === "undefined") {
				console.error(`${attr} "${key}" не найден`);
				return;
			}

			const isMainTable = el.closest("tbody.job_tbody");
			const prefix = isMainTable ? "skill" : "menu";

			if (jobSkills[key]) {
				el.classList.add(`${prefix}_update`);
			}

			el.innerHTML = renderers[attr](value);
		});
	});
	handleUrlScroll();
}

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

function renderValue(value) {
	return value;
}

function getValueRecursive(key, obj) {
	return key.split(".").reduce((acc, part) => acc?.[part], obj);
}

function handleUrlScroll() {
	const urlParams = new URLSearchParams(window.location.search);
	const encodedSkill = urlParams.get("skill");

	if (!encodedSkill) return;

	try {
		const decodedSkill = decodeURIComponent(atob(encodedSkill));
		const target = document.querySelector(`[db-skill='${decodedSkill}']`);

		if (!target) {
			console.warn("Скилл не найден на странице:", decodedSkill);
			return;
		}

		const tabElement = target.closest(".js-tab-content");
		if (tabElement && tabElement.dataset.tab) {
			if (typeof window.activateTab === "function") {
				window.activateTab(tabElement.dataset.tab);
			} else {
				const tabTrigger = document.querySelector(`.js-tab-trigger[data-tab="${tabElement.dataset.tab}"]`);
				if (tabTrigger) tabTrigger.click();
			}
		}

		setTimeout(() => {
			const offset = 48;
			const targetPosition = target.getBoundingClientRect().top + window.pageYOffset;

			window.scrollTo({
				top: targetPosition - offset,
				behavior: "smooth",
			});
		}, 50);
	} catch (error) {
		console.error("Ошибка декодирования skill:", error);
	}
}

function buildMenuItem(prefix, num, key, DB, jobSkills) {
	const skill = getValueRecursive(key, DB);
	const inner = skill ? renderSkillMenu(skill) : "";
	const updateClass = jobSkills[key] ? " menu_update" : "";
	return `<li><a href="#${prefix}_${num}" class="job_skill_icon${updateClass}" db-skill-menu="${key}">${inner}</a></li>`;
}

function countMatchingKeys(DB, name) {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const re = new RegExp(`^${escaped} (\\d+)$`);
	let max = 0;
	Object.keys(DB).forEach((key) => {
		const match = key.match(re);
		if (match) max = Math.max(max, parseInt(match[1], 10));
	});
	return max;
}

function keysForRole(DB, name, role) {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const re = new RegExp(`^${escaped} (\\d+)$`);

	return Object.keys(DB)
		.filter((key) => {
			const match = key.match(re);
			if (!match) return false;
			const entry = DB[key];
			return entry.job_class_01 === role || entry.job_class_02 === role || entry.job_class_03 === role;
		})
		.sort((a, b) => parseInt(a.match(re)[1], 10) - parseInt(b.match(re)[1], 10));
}

function renderJobMenu(DB, jobSkills) {
	document.querySelectorAll(".clearfix_dynamic").forEach((ul) => {
		const prefix = ul.dataset.prefix;
		const name = ul.dataset.name;
		const count = parseInt(ul.dataset.count, 10);

		if (!prefix || !name || !count) return;

		let listHtml = "";
		for (let i = 1; i <= count; i++) {
			const num = i.toString().padStart(2, "0");
			listHtml += buildMenuItem(prefix, num, `${name} ${num}`, DB, jobSkills);
		}

		ul.innerHTML = listHtml;
	});

	const menuConfig = DB._menu;
	if (!menuConfig) return;

	const buildList = (list) => {
		if (!list) return "";

		if (list.role) {
			const keys = keysForRole(DB, list.name, list.role);
			let html = `<ul class="clearfix">`;
			keys.forEach((key, i) => {
				const num = (i + 1).toString().padStart(2, "0");
				html += buildMenuItem(list.prefix, num, key, DB, jobSkills);
			});
			html += `</ul>`;
			return html;
		}

		const start = list.start ?? 1;
		const count = list.count ?? countMatchingKeys(DB, list.name);

		let html = `<ul class="clearfix">`;
		for (let i = 0; i < count; i++) {
			const num = (start + i).toString().padStart(2, "0");
			html += buildMenuItem(list.prefix, num, `${list.name} ${num}`, DB, jobSkills);
		}
		html += `</ul>`;
		return html;
	};

	const buildSection = (items) => items.map((item) => `<h2 class="job_nav_title"><a href="#${item.anchor}">${item.label}</a></h2>${buildList(item.list)}`).join("");

	const pveEl = document.querySelector('.nav_floating_list_wrapper [data-tab="pve"]');
	const pvpEl = document.querySelector('.nav_floating_list_wrapper [data-tab="pvp"]');

	if (pveEl && menuConfig.pve) pveEl.innerHTML = buildSection(menuConfig.pve);
	if (pvpEl && menuConfig.pvp) pvpEl.innerHTML = buildSection(menuConfig.pvp);
}
