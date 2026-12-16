
let pendingAction = null;
let timeoutId = null;

const WAIT_TIME = 1000;

// Show a small notification on the webpage.
function showMessage(message) {
  let toast = document.getElementById("multiclip-toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "multiclip-toast";

    Object.assign(toast.style, {
      position: "fixed",
      bottom: "25px",
      right: "25px",
      zIndex: "2147483647",
      background: "#1f2937",
      color: "white",
      padding: "12px 18px",
      borderRadius: "8px",
      fontSize: "14px",
      fontFamily: "Arial, sans-serif",
      boxShadow: "0 4px 12px rgba(0,0,0,0.3)"
    });

    document.documentElement.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.display = "block";

  clearTimeout(toast.hideTimer);
  toast.hideTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 1800);
}

// Get selected text from a text input, textarea, or webpage.
function getSelectedText() {
  const element = document.activeElement;

  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement
  ) {
    const start = element.selectionStart;
    const end = element.selectionEnd;

    if (start !== null && end !== null && start !== end) {
      return element.value.substring(start, end);
    }
  }

  return window.getSelection()?.toString() || "";
}

// Save text into one of the ten slots.
async function saveToSlot(slotNumber, text) {
  const result = await chrome.storage.local.get("slots");
  const slots = result.slots || Array(10).fill("");

  slots[slotNumber - 1] = text;

  await chrome.storage.local.set({ slots });
}

// Retrieve text from a slot.
async function getFromSlot(slotNumber) {
  const result = await chrome.storage.local.get("slots");
  const slots = result.slots || Array(10).fill("");

  return slots[slotNumber - 1] || "";
}

// Insert text at the current cursor position.
function insertText(text) {
  const element = document.activeElement;

  if (
    element instanceof HTMLTextAreaElement ||
    (
      element instanceof HTMLInputElement &&
      ["text", "search", "url", "tel", "password"].includes(element.type)
    )
  ) {
    const start = element.selectionStart;
    const end = element.selectionEnd;

    if (start === null || end === null) {
      showMessage("Cannot paste here.");
      return false;
    }

    element.setRangeText(text, start, end, "end");

    element.dispatchEvent(
      new Event("input", { bubbles: true })
    );

    return true;
  }

  if (element?.isContentEditable) {
    const success = document.execCommand("insertText", false, text);

    if (success) return true;
  }

  showMessage("Click inside an editable text field first.");
  return false;
}

// Handle the number pressed after Alt+C or Alt+V.
async function processNumber(number) {
  const action = pendingAction;
  pendingAction = null;

  clearTimeout(timeoutId);

  const slotNumber = number === "0" ? 10 : Number(number);

  if (action === "copy") {
    const selectedText = getSelectedText();

    if (!selectedText) {
      showMessage("Select some text before copying.");
      return;
    }

    try {
      await saveToSlot(slotNumber, selectedText);
      showMessage(`Saved to Slot ${slotNumber}`);
    } catch (error) {
      showMessage("Could not save this slot.");
    }
  }

  if (action === "paste") {
    try {
      const text = await getFromSlot(slotNumber);

      if (!text) {
        showMessage(`Slot ${slotNumber} is empty.`);
        return;
      }

      if (insertText(text)) {
        showMessage(`Pasted Slot ${slotNumber}`);
      }
    } catch (error) {
      showMessage("Could not retrieve this slot.");
    }
  }
}

// Listen for keyboard shortcuts.

// Listen for MultiClip keyboard shortcuts.
document.addEventListener("keydown", (event) => {

  // Ctrl + J = Copy
  // Ctrl + K = Paste
  if (
    event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.metaKey &&
    !event.repeat &&
    (event.key.toLowerCase() === "j" ||
     event.key.toLowerCase() === "k")
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();

    pendingAction =
      event.key.toLowerCase() === "j" ? "copy" : "paste";

    clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      pendingAction = null;
    }, WAIT_TIME);

    return;
  }

  // Number selects the slot.
  if (pendingAction && /^[0-9]$/.test(event.key)) {
    event.preventDefault();
    event.stopImmediatePropagation();

    processNumber(event.key);
    return;
  }

  // Cancel if another key is pressed.
  if (
    pendingAction &&
    !["Control", "Alt", "Shift", "Meta"].includes(event.key)
  ) {
    pendingAction = null;
    clearTimeout(timeoutId);
  }

}, true);



