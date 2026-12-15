async function loadCombos(container, registry) {
	try {
		const data = await loadJSON(`${dbUrl(CONFIG.DB.COMBO, container.dataset.combo)}?v=${CONFIG.VERSION.DB}&format=2`);
		const content = document.createDocumentFragment();
		content.append(comboElement("h2", "job_title", data.title), comboElement("p", "job_combo_text", data.description));

		if (data.forms) {
			content.append(comboElement("h3", "job_hud_title", data.subtitle), renderForms(data, registry));
			if (data.note) content.append(comboElement("p", "job_notes", data.note));
		} else {
			const diagram = comboElement("div", "job_combo");
			const title = comboElement("div", "job_combo_title clearfix");
			title.append(
				comboElement("h3", "job_combo_title_sequence", data.sequenceLabel),
				comboElement("h3", "job_combo_title_effect", data.effectLabel)
			);
			const detail = comboElement("div", "job_combo_detail");
			for (const combo of data.combos) detail.append(renderCombo(combo, registry));
			diagram.append(title, detail);
			if (data.note) diagram.append(comboElement("p", "job_notes", data.note));
			content.append(diagram);
		}
		container.replaceChildren(content);
	} catch (error) {
		console.error("Не удалось отобразить комбо", error);
		container.textContent = "Не удалось загрузить схемы комбо.";
	}
}

function comboElement(tag, className, text) {
	const element = document.createElement(tag);
	if (className) element.className = className;
	if (text) {
		const lines = text.split("\n");
		lines.forEach((line, index) => {
			if (index) element.append(document.createElement("br"));
			element.append(line);
		});
	}
	return element;
}

function renderComboStep(step, registry, className, form = false) {
	const cell = comboElement("div", className);
	if (!step) return cell;

	const entry = registry.get(step.skill);
	if (!entry) {
		console.warn("В комбо отсутствует умение", step.skill);
		cell.append(comboElement("p", null, step.skill || "Не указано умение"));
		return cell;
	}

	const {skill, row} = entry;
	const link = comboElement("a", "job_combo_skill_icon");
	link.href = `#${row.id}`;
	const image = document.createElement("img");
	image.src = getIconUrl(skill.skill_icon);
	image.alt = skill.name;
	image.width = image.height = 76;
	link.append(image);
	const label = comboElement("p", form ? "job_monkcombo_action_skill_name" : null, skill.name);
	const related = step.previous || step.alternate;
	if (related) {
		const other = registry.get(related);
		if (other) label.append(step.inline ? " " : document.createElement("br"), `(${other.skill.name})`);
		else console.warn("В комбо отсутствует связанное умение", related);
	}
	if (step.caption) label.append(step.breakBeforeCaption ? document.createElement("br") : " ", step.caption);

	if (form) {
		const icon = comboElement("div", "job_monkcombo_action_skill_icon");
		icon.append(link);
		cell.append(icon, label);
	} else {
		cell.append(link, label);
	}
	return cell;
}

function appendComboSteps(parent, steps, registry, columns = steps.length, markLast = true) {
	for (let i = 0; i < columns; i++) {
		let suffix = "";
		if (markLast && i === columns - 1) suffix = "_last";
		else if (i === 0 && columns === 4) suffix = "_first";
		parent.append(renderComboStep(steps[i], registry, "job_combo_root_skill" + suffix));
	}
}

function comboEffect(effect, extraClass = "") {
	const block = comboElement("div", extraClass + "job_combo_root_effect");
	if (effect) {
		for (const paragraph of [effect].flat()) block.append(comboElement("p", null, paragraph));
	}
	return block;
}

function renderCombo(combo, registry) {
	const {layout, steps, rows, effect} = combo;
	if (layout === "root_gunbreaker") {
		const group = comboElement("div", "job_combo_root_gunbreaker");
		const chains = comboElement("div", "job_combo_gunbreaker");
		for (const row of rows) chains.append(renderCombo(row, registry));
		group.append(chains, comboEffect(effect));
		return group;
	}

	const root = comboElement("div", `job_combo_root job_combo_${layout}`);
	switch (layout) {
		case "dragoon_04": {
			const start = comboElement("div", "job_combo_dragoon_04_start");
			appendComboSteps(start, combo.start, registry, combo.start.length, false);
			root.append(start);
			combo.branches.forEach((branch, index) => {
				const name = `job_combo_dragoon_04_0${index + 1}`;
				const sequence = comboElement("div", name);
				appendComboSteps(sequence, branch.steps, registry, branch.steps.length, false);
				root.append(sequence, comboEffect(branch.effect, name + "_effect "));
			});
			const end = comboElement("div", "job_combo_dragoon_04_end");
			appendComboSteps(end, combo.end, registry);
			root.append(end);
			break;
		}
		case "viper":
			for (const row of rows) {
				const inner = comboElement("div", `job_combo_viper_inner job_combo_${row.layout}`);
				appendComboSteps(inner, row.steps, registry);
				root.append(inner);
			}
			break;
		case "root_dancer":
			for (const row of rows) {
				const chain = comboElement("div", `job_combo_root job_combo_${row.layout}`);
				for (const sequence of row.sequences) {
					const inner = comboElement("div", `job_combo_${row.layout}_inner`);
					appendComboSteps(inner, sequence, registry);
					chain.append(inner);
				}
				if (row.chances) {
					const chances = comboElement("div", `job_combo_${row.layout}_percent`);
					for (const chance of row.chances) {
						const cell = comboElement("div", "job_combo_root_skill");
						const label = document.createElement("p");
						label.append(comboElement("span", null, chance));
						cell.append(label);
						chances.append(cell);
					}
					chain.append(chances);
				}
				chain.append(comboEffect(row.effect));
				root.append(chain);
			}
			break;
		default:
			appendComboSteps(root, steps, registry, Math.max(3, steps.length));
	}
	if (effect !== undefined) root.append(comboEffect(effect));
	return root;
}

function renderForms({forms, arrow}, registry) {
	const root = comboElement("div", "job_monkcombo");
	forms.forEach((form, index) => {
		if (index) {
			const divider = comboElement("div", "job_monkcombo_arrow");
			const image = document.createElement("img");
			image.src = `/Assets/images/promo/${arrow.src}`;
			image.width = arrow.width;
			image.height = arrow.height;
			image.alt = "";
			divider.append(image);
			root.append(divider);
		}
		const panel = comboElement("div", "job_monkcombo_action");
		panel.append(comboElement("h4", "job_monkcombo_action_title", form.title));
		form.steps.forEach((step, i) => {
			const suffix = i === form.steps.length - 1 ? "_last" : "";
			panel.append(renderComboStep(step, registry, "job_monkcombo_action_skill" + suffix, true));
		});
		panel.append(
			comboElement("strong", "job_monkcombo_action_effect_title", form.effectLabel),
			comboElement("p", "job_monkcombo_action_effect_text", form.effect)
		);
		root.append(panel);
	});
	return root;
}
