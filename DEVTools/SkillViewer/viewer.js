const fileUrl = cdnUrl(CONFIG.CDN.SEARCH);
fetch(fileUrl)
	.then((response) => response.json())
	.then((data) => {
		const output = document.getElementById("output");
		output.innerHTML = "";

		data.forEach((job) => {
			const normalizedJobName = job.job.replace(/\s+/g, "_").toLowerCase();
			const classSection = document.createElement("div");
			classSection.className = "class-section";
			classSection.innerHTML = `<div class="class-title">${job.job}</div>`;

			const skillsGrid = document.createElement("div");
			skillsGrid.className = "skills-grid";

			job.skills.forEach((skill) => {
				const skillDiv = document.createElement("div");
				skillDiv.className = "skill";
				skillDiv.innerHTML = `
                            <img src="${getIconUrl(skill.icon)}" alt="${skill.skill}">
                            <div>
                                <strong>${skill.skill}</strong>
                                <span>${skill.level}</span>
                            </div>
                        `;
				skillsGrid.appendChild(skillDiv);
			});

			classSection.appendChild(skillsGrid);
			output.appendChild(classSection);
		});
	})
	.catch((error) => {
		alert("Ошибка загрузки JSON: " + error.message);
	});
