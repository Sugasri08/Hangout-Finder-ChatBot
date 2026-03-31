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

function buildPrompt(location, budget, preference) {
  let prompt = `Suggest 5 good hangout spots in ${location}`;

  if (budget) {
    prompt += ` with ${budget} budget`;
  }

  if (preference) {
    prompt += ` and ${preference} preference`;
  }

  prompt += `. Make it sound friendly and natural.`;

  return prompt;
}

async function sendMessage() {
  const userText = messageInput.value.trim();
  const budget = budgetSelect.value;
  const preference = preferenceSelect.value;

  if (!userText) {
    addMessage("Please enter a location first 📍", "system");
    return;
  }

  // What user sees in chat (natural)
  let displayMessage = userText;
  const selected = [];

  if (budget) selected.push(`${budget} budget`);
  if (preference) selected.push(preference);

  if (selected.length > 0) {
    displayMessage += ` (${selected.join(", ")})`;
  }

  // What AI gets (smart prompt)
  const finalPrompt = buildPrompt(userText, budget, preference);

  addMessage(displayMessage, "user");
  messageInput.value = "";

  setLoading(true);
  const loadingMsg = addMessage("Finding cool places for you... ✨", "bot");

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