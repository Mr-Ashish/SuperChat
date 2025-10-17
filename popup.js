// Get the button element from popup.html
const changeColorBtn = document.getElementById('changeColorBtn');

// Add a click event listener to the button
changeColorBtn.addEventListener('click', async () => {
  // Get the current active tab
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Execute a script on that tab
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: setPageBackgroundColor,
  });
});

// This function will be executed on the webpage
function setPageBackgroundColor() {
  document.body.style.backgroundColor = '#FFA500';
}
