// Runs before CSS paints to avoid a flash of the wrong theme. Saved choice wins, else the OS preference.
try {
  var t = localStorage.getItem("theme");
  if (t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.classList.add("dark-mode");
} catch (e) {}
