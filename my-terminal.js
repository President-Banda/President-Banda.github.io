"use strict";

const form = document.querySelector("#terminal-form");
const input = document.querySelector("#command-input");
const output = document.querySelector("#terminal-output");
const screen = document.querySelector("#terminal-screen");
const welcome = document.querySelector("#welcome");
const promptPath = document.querySelector(".prompt-path");
const home = "/portfolio";
const directories = ["about", "projects", "credentials", "contact"];
const commandHistory = [];
const sessionLimit = 24;
let directory = home;
let historyIndex = 0;
let draft = "";
let lastCompletion = "";
let recording = null;

const commands = new Map([
  ["about", ["Read about Albert", entry => showSection(entry, "about")]],
  ["projects", ["Explore my work", entry => showSection(entry, "projects")]],
  ["credentials", ["See selected credentials", entry => showSection(entry, "credentials")]],
  ["contact", ["Find me online", entry => showSection(entry, "contact")]],
  ["help", ["Show available commands", showHelp]],
  ["ls", ["List a directory", listDirectory]],
  ["cd", ["Change directory, e.g. cd projects", changeDirectory]],
  ["pwd", ["Print the current path", entry => print(entry, directory)]],
  ["cat", ["Read a file, e.g. cat ~/about/readme.txt", readFile]],
  ["whoami", ["Show the portfolio owner", entry => print(entry, "Albert Banda · @President-Banda")]],
  ["echo", ["Print text", (entry, args) => print(entry, args)]],
  ["joke", ["Tell a programming joke", tellJoke]],
  ["record", ["Save a session link with record start or record stop", recordSession]],
  ["credits", ["Show the inspiration for this site", showCredits]],
  ["clear", ["Clear the screen", clearScreen]],
]);

function print(entry, text, className = "output-text") {
  const line = document.createElement("p");
  line.className = className;
  line.textContent = text;
  entry.append(line);
  return line;
}

function commandButton(label, command) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "inline-command";
  button.dataset.command = command;
  button.textContent = label;
  return button;
}

function showHelp(entry) {
  const list = document.createElement("ul");
  list.className = "output-list";
  for (const [name, [description]] of commands) {
    const item = document.createElement("li");
    const needsArguments = ["cd", "cat", "echo", "record"].includes(name);
    const button = commandButton(name, name);
    if (needsArguments) button.dataset.prefill = "";
    item.append(button, description);
    list.append(item);
  }
  entry.append(list);
}

function showSection(entry, section) {
  const template = document.getElementById(section + "-content");
  entry.append(template.content.cloneNode(true));
}

function resolvePath(path) {
  const expanded = path.replace(/^~(?=\/|$)/, home);
  const absolute = expanded.startsWith("/") ? expanded : directory + "/" + expanded;
  const parts = [];
  for (const part of absolute.split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  }
  return "/" + parts.join("/");
}

function sectionAt(path) {
  return directories.find(section => path === home + "/" + section);
}

function changeDirectory(entry, args) {
  const path = resolvePath(args || "~");
  if (path !== home && !sectionAt(path)) {
    print(entry, "cd: no such directory: " + args, "error");
    return;
  }
  directory = path;
  promptPath.textContent = "~" + directory.slice(home.length);
}

function listDirectory(entry, args) {
  const path = resolvePath(args || ".");
  const list = document.createElement("ul");
  list.className = "output-list listed-files";
  const section = sectionAt(path);
  const items = path === home
    ? directories.map(name => [name + "/", "cd ~/" + name])
    : [["readme.txt", "cat ~/" + section + "/readme.txt"]];

  if (path !== home && !section) {
    print(entry, "ls: no such directory: " + args, "error");
    return;
  }

  for (const [name, command] of items) {
    const item = document.createElement("li");
    item.append(commandButton(name, command));
    list.append(item);
  }
  entry.append(list);
}

function readFile(entry, args) {
  const path = resolvePath(args);
  const section = directories.find(name => path === home + "/" + name + "/readme.txt");
  if (section) showSection(entry, section);
  else print(entry, args ? "cat: no such file: " + args : "Usage: cat <file>", "error");
}

function tellJoke(entry, args, replay) {
  const joke = "Why do programmers prefer dark mode? Because light attracts bugs.";
  if (replay || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    print(entry, joke);
    return;
  }
  const visible = print(entry, "");
  visible.setAttribute("aria-hidden", "true");
  print(entry, joke, "sr-only");
  let length = 0;
  const typing = setInterval(() => {
    if (!visible.isConnected || length >= joke.length) {
      clearInterval(typing);
      return;
    }
    length += 2;
    visible.textContent = joke.slice(0, length);
    scrollToOutput();
  }, 22);
}

function showCredits(entry) {
  const line = print(entry, "Inspired by ");
  const link = document.createElement("a");
  link.href = "https://www.freecodecamp.org/news/how-to-create-an-interactive-terminal-portfolio-website/";
  link.textContent = "Jakub T. Jankiewicz’s freeCodeCamp tutorial";
  line.append(link, ".");
}

function clearScreen() {
  welcome.hidden = true;
  output.replaceChildren();
}

function recordSession(entry, action) {
  if (action === "start") {
    recording = { directory, lines: [] };
    print(entry, "Recording started. Commands will appear in the shareable URL.");
    return;
  }
  if (action !== "stop" || !recording) {
    print(entry, "Use record start to begin a session, then record stop to get a link.", "error");
    return;
  }
  if (recording.lines.length) {
    const url = new URL(location.href);
    url.hash = "session=" + encodeURIComponent(JSON.stringify(recording));
    const link = document.createElement("a");
    link.href = url.href;
    link.textContent = "Shareable session link ↗";
    entry.append(link);
  } else {
    print(entry, "Run a command while recording to create a session link.");
  }
  recording = null;
}

function replaySession() {
  const prefix = "#session=";
  if (!location.hash.startsWith(prefix)) return;

  let session;
  try {
    session = JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
  } catch {
    return;
  }
  if (!session || !Array.isArray(session.lines) || session.lines.length > sessionLimit) return;
  if (session.directory === home || sectionAt(session.directory)) {
    changeDirectory(output, session.directory);
  }
  for (const line of session.lines) {
    if (typeof line === "string" && line.length <= input.maxLength) run(line, true);
  }
}

function scrollToOutput() {
  screen.scrollTop = screen.scrollHeight;
}

function run(raw, replay = false) {
  const line = raw.trim();
  if (!line) return;

  const token = line.match(/^\S+/)[0];
  const name = token.toLowerCase();
  const command = commands.get(name);
  if (replay && (!command || name === "record")) return;

  if (!replay && commandHistory.at(-1) !== line) commandHistory.push(line);
  historyIndex = commandHistory.length;
  draft = "";
  lastCompletion = "";

  const entry = document.createElement("div");
  entry.className = "entry";
  const commandLine = print(entry, promptPath.textContent + " $ ", "command-line");
  const highlighted = document.createElement("span");
  highlighted.className = "command-name";
  highlighted.textContent = token;
  commandLine.append(highlighted, line.slice(token.length));
  output.append(entry);

  if (command) command[1](entry, line.slice(token.length).trimStart(), replay);
  else print(entry, name + ": command not found. Try help.", "error");

  if (recording && command && name !== "record") {
    recording.lines.push(line);
    if (recording.lines.length === sessionLimit) {
      const notice = document.createElement("div");
      notice.className = "entry";
      output.append(notice);
      print(notice, "Recording limit reached.");
      recordSession(notice, "stop");
    }
  }
  scrollToOutput();
}

function completeCommand(event) {
  const value = input.value;
  if (event.shiftKey || !value.trim() || value === lastCompletion) return;

  const [command, path] = value.trimStart().split(/\s+/, 2);
  const name = command.toLowerCase();
  let completions;
  if (path === undefined) {
    completions = [...commands.keys()].filter(candidate => candidate.startsWith(name));
  } else if (["cd", "ls", "cat"].includes(name)) {
    const slash = path.lastIndexOf("/");
    const prefix = path.slice(0, slash + 1);
    const parent = resolvePath(prefix || ".");
    let names = [];
    if (parent === home) names = directories;
    else if (sectionAt(parent) && name === "cat") names = ["readme.txt"];
    completions = names
      .map(candidate => prefix + candidate)
      .filter(candidate => candidate.startsWith(path))
      .map(candidate => command + " " + candidate);
  } else {
    return;
  }

  if (!completions.length || (completions.length === 1 && completions[0] === value)) return;
  event.preventDefault();
  if (completions.length === 1) {
    input.value = completions[0] + (path === undefined ? " " : "");
    return;
  }
  const entry = document.createElement("div");
  entry.className = "entry";
  print(entry, completions.join("   "));
  output.append(entry);
  lastCompletion = value;
  scrollToOutput();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const line = input.value;
  input.value = "";
  run(line);
  input.focus({ preventScroll: true });
});

input.addEventListener("input", () => { lastCompletion = ""; });
input.addEventListener("keydown", event => {
  if (event.key === "Tab") {
    completeCommand(event);
  } else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && commandHistory.length) {
    event.preventDefault();
    if (historyIndex === commandHistory.length) draft = input.value;
    const step = event.key === "ArrowUp" ? -1 : 1;
    historyIndex = Math.min(commandHistory.length, Math.max(0, historyIndex + step));
    input.value = commandHistory[historyIndex] ?? draft;
    input.setSelectionRange(input.value.length, input.value.length);
    lastCompletion = "";
  }
});

document.addEventListener("click", event => {
  const button = event.target.closest("button[data-command]");
  if (!button) return;

  if (Object.hasOwn(button.dataset, "prefill")) {
    input.value = button.dataset.command + " ";
    input.focus();
    return;
  }
  run(button.dataset.command);
  screen.scrollIntoView({ block: "nearest" });
});

form.hidden = false;
replaySession();
