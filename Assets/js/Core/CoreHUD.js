document.addEventListener("DOMContentLoaded", () => {
	if (!JOB?.files.hud) return;
	for (const container of document.querySelectorAll("[data-hud]")) loadHUD(container);
});

async function loadHUD(container) {
	try {
		const data = await loadJSON(`${JOB.files.hud}?v=${CONFIG.VERSION.DB}`);
		const content = document.createDocumentFragment();
		content.append(hudElement("h2", "job_title", data.title));

		for (const section of data.sections) {
			const target = section.simple ? hudElement("div", "job_hud_layout--pve_simple") : content;
			target.append(hudElement("h3", "job_hud_title", section.title));
			for (const block of section.blocks) target.append(renderHUDBlock(block));
			if (section.simple) content.append(target);
		}
		container.replaceChildren(content);
	} catch (error) {
		console.error("Не удалось отобразить шкалу профессии", error);
		container.textContent = "Не удалось загрузить описание шкалы профессии.";
	}
}

function hudElement(tag, className, text) {
	const element = document.createElement(tag);
	if (className) element.className = className;
	if (text) element.textContent = text;
	return element;
}

function renderHUDText(text, className = "job_hud_text") {
	const paragraph = hudElement("p", className);
	for (const part of text.split(/(\[[^\]\n]+\]|\n)/)) {
		if (part === "\n") paragraph.append(document.createElement("br"));
		else if (part.startsWith("[") && part.endsWith("]")) paragraph.append(hudElement("span", "txt_red", part.slice(1, -1)));
		else paragraph.append(part);
	}
	return paragraph;
}

function hudImage({src, width, height, alt}, className) {
	const image = hudElement("img", className);
	image.src = `/Assets/images/promo/${src}`;
	image.alt = alt ?? "";
	image.width = width;
	image.height = height;
	return image;
}

function renderHUDTable(rows, layout = "") {
	const table = hudElement("table", `job_hud_layout--pve ${layout}`.trim());
	const body = table.createTBody();
	for (const cells of rows) {
		const row = body.insertRow();
		for (const item of cells) {
			const cell = hudElement(item?.header ? "th" : "td", item?.style);
			row.append(cell);
			if (!item) continue;
			if (item.span) cell.colSpan = item.span;
			if (item.title) cell.append(renderHUDText(item.title, "job_hud_layout--pve_simple_title"));
			if (item.src) cell.append(hudImage(item));
			if (item.caption != null) cell.append(renderHUDText(item.caption, "job_hud_layout--pve_simple_caption"));
			if (item.text) cell.append(renderHUDText(item.text, "job_hud_layout--pve_simple_text"));
		}
	}
	return table;
}

function renderHUDBlock(block) {
	const textClass = `job_hud_text ${block.style || ""}`.trim();
	switch (block.type) {
		case "text":
			return renderHUDText(block.content, textClass);
		case "image":
			return renderHUDTable([[{header: true, ...block}]]);
		case "gallery":
			return renderHUDTable(block.rows, block.layout);
		case "imageText": {
			const layout = block.layout ? "job_hud_layout " : "";
			const wrapper = hudElement("div", `${layout}job_hud_layout--mb${block.spacing ?? 32} clearfix`);
			wrapper.append(hudImage(block, "job_hud_image"), renderHUDText(block.content, textClass));
			return wrapper;
		}
		case "divider":
			return hudElement("hr", "job_hud_layout--border");
		default:
			throw new Error(`Неизвестный тип блока шкалы: ${block.type}`);
	}
}
