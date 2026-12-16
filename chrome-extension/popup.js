const slotsContainer = document.getElementById("slots");

async function getSlots() {
  const result = await chrome.storage.local.get("slots");

  return result.slots || Array(10).fill("");
}

async function saveSlot(index, text) {
  const slots = await getSlots();
  slots[index] = text;

  await chrome.storage.local.set({ slots });
}

async function renderSlots() {
  const slots = await getSlots();

  slotsContainer.innerHTML = "";

  slots.forEach((text, index) => {
    const slot = document.createElement("div");
    slot.className = "slot";

    const heading = document.createElement("h3");
    heading.textContent = `Slot ${index + 1}`;

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.placeholder = "Enter or save text here...";

    const saveButton = document.createElement("button");
    saveButton.textContent = "Save clipboard";

    saveButton.addEventListener("click", async () => {
      try {
        const clipboardText = await navigator.clipboard.readText();
        textarea.value = clipboardText;
        await saveSlot(index, clipboardText);
        saveButton.textContent = "Saved!";
        setTimeout(() => saveButton.textContent = "Save clipboard", 1000);
      } catch (error) {
        alert("Could not read clipboard. Check Chrome permissions.");
      }
    });

    const copyButton = document.createElement("button");
    copyButton.textContent = "Copy";

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(textarea.value);
        await saveSlot(index, textarea.value);
        copyButton.textContent = "Copied!";
        setTimeout(() => copyButton.textContent = "Copy", 1000);
      } catch (error) {
        alert("Could not copy text.");
      }
    });

    textarea.addEventListener("input", () => {
      saveSlot(index, textarea.value);
    });

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(saveButton, copyButton);

    slot.append(heading, textarea, actions);
    slotsContainer.appendChild(slot);
  });
}

renderSlots();
