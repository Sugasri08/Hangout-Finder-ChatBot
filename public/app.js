const chat = document.getElementById("chat");
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const budgetSelect = document.getElementById("budget");
const preferenceSelect = document.getElementById("preference");

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = `message ${type}`;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

function setLoading(isLoading) {
  sendButton.disabled = isLoading;
  messageInput.disabled = isLoading;
  budgetSelect.disabled = isLoading;
  preferenceSelect.disabled = isLoading;
  sendButton.textContent = isLoading ? "..." : "Send";
}

async function sendMessage() {
  const userText = messageInput.value.trim();
  const budget = budgetSelect.value;
  const preference = preferenceSelect.value;

  if (!userText) return;

  let finalPrompt = userText;

  if (budget || preference) {
    const extra = [];
    if (budget) extra.push(`budget: ${budget}`);
    if (preference) extra.push(`preference: ${preference}`);
    finalPrompt += ` (${extra.join(", ")})`;
  }

  addMessage(finalPrompt, "user");
  messageInput.value = "";

  setLoading(true);
  const loadingMsg = addMessage("Finding the best hangout spots for you...", "bot");

  try {
    const response = await fetch("/api/hangout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: finalPrompt })
    });

    const data = await response.json();

    loadingMsg.remove();

    if (!response.ok) {
      addMessage(
        data.error
          ? `Error: ${data.error}`
          : "Something went wrong. Please try again.",
        "bot"
      );
      console.error("API error:", data);
      return;
    }

    addMessage(data.reply || "No response received.", "bot");
  } catch (error) {
    loadingMsg.remove();
    addMessage("Server error. Please check if the backend is running.", "bot");
    console.error("Fetch error:", error);
  } finally {
    setLoading(false);
    messageInput.focus();
  }
}

sendButton.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    sendMessage();
  }
});