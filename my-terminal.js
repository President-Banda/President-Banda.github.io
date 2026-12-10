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
const jokes = [
  "Why do programmers prefer dark mode? Because light attracts bugs.",
  "A SQL query walks into a bar, sees two tables, and asks: May I join you?",
  "Why did the developer go broke? They used up all their cache.",
  "Why was the JavaScript developer sad? They didn’t know how to console themselves.",
  "Why do programmers mix up Halloween and Christmas? OCT 31 equals DEC 25.",
  "Why did the developer quit the band? Too many unresolved dependencies.",
  "How does a computer get drunk? It takes screenshots.",
  "Why did the integer need a break? It was under too much stress to be positive.",
  "Why do programmers hate nature? It has too many bugs and no issue tracker.",
  "Why did the function cross the road? Its caller was on the other side.",
];
const lightningBolt = [
  "              /|",
  "             / |",
  "            /  |",
  "           /   |",
  "          /    |",
  "         /     |",
  "        /      |____",
  "       /________    /",
  "               /   /",
  "              /   /",
  "             /   /",
  "            /   /",
  "           /   /",
  "          /   /",
  "         /   /",
  "        /___/",
].join("\n");
const ashPile = [
  "                   .",
  "             )        .",
  "            (   .      )",
  "         .   )        (",
  "          _.-:~:..:_",
  "     __..-:::::..:::-..__",
  "  ._/.:.::.#:..:.:..#::.:\\_.",
  " /::..:#:..:.::..::.#:..:.::\\",
  " \\_..::...:._::._:...::..:_/",
  "    `--..__........__..--'",
].join("\n");
const fireFrames = [
  [
    "        .                 *",
    "              )     .",
    "    *        /\\             )",
    "         )  (  )   /\\      /\\",
    "   /\\   /\\ / )  \\ (  )  ) (  )",
    "  (  ) (  (   (  )/  \\ /\\ /  \\",
    "_/^^^^\\/^^^^\\_/^^^\\_/^^\\_/^^^\\__",
  ],
  [
    "    *               .",
    "           .                 )",
    "          )         )       /\\",
    "   )     /\\    .   /\\   )  (  )",
    "  /\\    (  )  /\\  (  ) /\\ /  \\",
    " (  )   / )  (  ) /   (  (  ) )",
    "_/^^^\\_/^^^^\\/^^^\\_/^^\\_/^^^^^\\_",
  ],
  [
    "              .           *",
    "   .                  )",
    "         )     *     /\\",
    "        /\\       )  (  )    )",
    "  /\\   (  )   ) /\\  /  \\   /\\",
    " (  ) /  ( \\ /\\(  )(   )  (  )",
    "_/^^^\\_/^^^\\/^^^^\\_/^^^\\_/^^^^\\_",
  ],
];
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
  ["ls", ["List files with Unix-style details (also ls -l)", (entry, path) => listDirectory(entry, path, "ls")]],
  ["tree", ["Show the directory tree expanded", (entry, path) => listDirectory(entry, path, "tree")]],
  ["cd", ["Change directory, e.g. cd projects", changeDirectory]],
  ["pwd", ["Print the current path", entry => print(entry, directory)]],
  ["cat", ["Read a file, e.g. cat ~/about/readme.txt", readFile]],
  ["whoami", ["Show the portfolio owner", entry => print(entry, "Albert Banda · @President-Banda")]],
  ["echo", ["Print text", (entry, args) => print(entry, args)]],
  ["joke", ["Tell a random joke, or choose one with joke 1–10", tellJoke]],
  ["rm", ["Burn the transcript, or use rm -Rf for a 10-second storm", burnScreen]],
  ["record", ["Save a session link with record start or record stop", recordSession]],
  ["credits", ["Show the inspiration for this site", showCredits]],
  ["clear", ["Clear the screen", () => resetScreen()]],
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
  if (!args || args === "~" || args === "~/") resetScreen(true);
}

function fileIcon(type, section = "") {
  const icon = document.createElement("span");
  icon.className = "file-icon file-icon-" + type;
  if (section) icon.classList.add("file-icon-" + section);
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function listingDetails(row, section, isFolder) {
  row.classList.add("listing-row");
  const template = document.getElementById(section + "-content");
  let size = 4096;
  if (!isFolder) {
    const text = template.content.textContent.split("\n").map(line => line.trim()).filter(Boolean).join("\n");
    size = new TextEncoder().encode(text + "\n").length;
  }
  const metadata = document.createElement("span");
  metadata.className = "listing-meta";
  const fields = [
    ["mode", isFolder ? "dr-xr-xr-x" : "-r--r--r--", "Permissions"],
    ["links", isFolder ? "2" : "1", "Hard links"],
    ["owner", "albert", "Owner"],
    ["group", "users", "Group"],
    ["size", size, "Size in bytes"],
  ];
  for (const [field, value, title] of fields) {
    const column = document.createElement("span");
    column.className = "listing-" + field;
    column.title = title;
    column.textContent = value;
    metadata.append(column);
  }
  const modified = document.createElement("time");
  modified.dateTime = template.dataset.modified;
  modified.textContent = modified.dateTime;
  modified.title = "Last modified";
  metadata.append(modified);
  row.prepend(metadata);
}

function readmeItem(section) {
  const item = document.createElement("li");
  const button = commandButton("readme.txt", "cat ~/" + section + "/readme.txt");
  button.classList.add("listing-name");
  button.prepend(fileIcon("document"));
  item.append(button);
  listingDetails(item, section, false);
  return item;
}

function listDirectory(entry, args, command) {
  if (command === "ls") args = args.replace(/^-l(?:\s+|$)/, "");
  const path = resolvePath(args || ".");
  const section = sectionAt(path);
  if (path !== home && !section) {
    print(entry, command + ": no such directory: " + args, "error");
    return;
  }

  const list = document.createElement("ul");
  list.className = "files-list";
  if (section) {
    list.append(readmeItem(section));
    entry.append(list);
    return;
  }

  for (const name of directories) {
    const item = document.createElement("li");
    item.className = "folder-row";
    const folder = document.createElement("details");
    folder.open = command === "tree";
    const label = document.createElement("summary");
    const folderName = document.createElement("span");
    folderName.className = "listing-name";
    folderName.append(fileIcon("folder", name), name + "/");
    label.append(folderName);
    listingDetails(label, name, true);
    const children = document.createElement("ul");
    children.className = "files-list folder-children";
    children.append(readmeItem(name));
    folder.append(label, children);
    const enter = commandButton("cd", "cd ~/" + name);
    enter.setAttribute("aria-label", "Change directory to " + name);
    item.append(folder, enter);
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
  if (args && (!/^[1-9]\d*$/.test(args) || Number(args) > jokes.length)) {
    print(entry, "Usage: joke [1–" + jokes.length + "]", "error");
    return;
  }
  const index = args ? Number(args) - 1 : Math.floor(Math.random() * jokes.length);
  const joke = jokes[index];
  const recordedCommand = "joke " + (index + 1);
  if (replay || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    print(entry, joke);
    return recordedCommand;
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
  return recordedCommand;
}

function showCredits(entry) {
  const line = print(entry, "Inspired by ");
  const link = document.createElement("a");
  link.href = "https://www.freecodecamp.org/news/how-to-create-an-interactive-terminal-portfolio-website/";
  link.textContent = "Jakub T. Jankiewicz’s freeCodeCamp tutorial";
  line.append(link, ".");
}

function resetScreen(showWelcome = false) {
  document.querySelector(".ascii-fire")?.remove();
  screen.classList.remove("terminal-ashes");
  welcome.hidden = !showWelcome;
  output.replaceChildren();
}

function revealAshes(transcript, storm) {
  welcome.hidden = true;
  for (const entry of transcript) entry.remove();
  const ashes = document.createElement("div");
  ashes.className = "entry";
  if (storm) {
    screen.classList.add("terminal-ashes");
    ashes.classList.add("ashes-reveal");
    const graphic = document.createElement("pre");
    graphic.className = "ashes-art";
    graphic.setAttribute("aria-hidden", "true");
    graphic.textContent = ashPile;
    ashes.append(graphic);
  }
  print(ashes, "Nothing but ASCII ashes. Type cd ~ to return home.");
  output.prepend(ashes);
  scrollToOutput();
}

function burnScreen(entry, args, replay) {
  const storm = /^-Rf(?:\s|$)/.test(args);
  if (storm) document.querySelector(".ascii-fire")?.remove();
  else resetScreen();

  const transcript = Array.from(output.children);
  const animate = !replay && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!storm || !animate) revealAshes(transcript, storm);
  if (!animate) return;

  const duration = storm ? 10000 : 1650;
  const fire = document.createElement("div");
  fire.className = "ascii-fire";
  if (storm) fire.classList.add("ascii-storm");
  fire.setAttribute("aria-hidden", "true");
  fire.style.setProperty("--fire-duration", duration + "ms");
  const flames = document.createElement("pre");
  flames.className = "ascii-fire-flames";
  fire.append(flames);
  if (storm) {
    for (const [position, delay] of [["26%", "1.4s"], ["73%", "4.2s"], ["52%", "7s"]]) {
      const bolt = document.createElement("pre");
      bolt.className = "ascii-lightning";
      bolt.style.setProperty("--bolt-x", position);
      bolt.style.setProperty("--bolt-delay", delay);
      bolt.textContent = lightningBolt;
      fire.append(bolt);
    }
  }
  document.body.append(fire);

  const tileWidth = 36;
  const tileHeight = fireFrames[0].length;
  let frame = 0;
  const draw = () => {
    let rows = tileHeight;
    let columns = 5;
    if (storm) {
      const { fontSize, lineHeight } = getComputedStyle(flames);
      rows = Math.ceil(fire.clientHeight / parseFloat(lineHeight)) + 1;
      columns = Math.ceil(fire.clientWidth / (tileWidth * parseFloat(fontSize) / 2)) + 1;
    }
    flames.textContent = Array.from({ length: rows }, (_, row) => {
      const band = Math.floor(row / tileHeight);
      return Array.from({ length: columns }, (_, column) => {
        const tile = fireFrames[(frame + column + band * 2) % fireFrames.length];
        return tile[row % tileHeight].padEnd(tileWidth);
      }).join("").slice((band % 3) * 9);
    }).join("\n");
    frame += 1;
  };
  draw();
  const flicker = setInterval(() => {
    if (fire.isConnected) draw();
    else endFire();
  }, 145);
  const revealTimer = storm ? setTimeout(() => {
    if (fire.isConnected) revealAshes(transcript, true);
  }, 9000) : null;
  const endTimer = setTimeout(endFire, duration);

  function endFire() {
    clearInterval(flicker);
    clearTimeout(revealTimer);
    clearTimeout(endTimer);
    fire.remove();
  }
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
  screen.scrollTop = output.childElementCount ? screen.scrollHeight : 0;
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

  let recordedCommand;
  if (command) recordedCommand = command[1](entry, line.slice(token.length).trimStart(), replay);
  else print(entry, name + ": command not found. Try help.", "error");

  if (recording && command && name !== "record") {
    recording.lines.push(typeof recordedCommand === "string" ? recordedCommand : line);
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

  const [command, argument, target] = value.trimStart().split(/\s+/, 3);
  const name = command.toLowerCase();
  const longListing = name === "ls" && argument === "-l";
  const path = longListing ? target ?? "" : argument;
  let completions;
  if (path === undefined) {
    completions = [...commands.keys()].filter(candidate => candidate.startsWith(name));
  } else if (["cd", "ls", "tree", "cat"].includes(name)) {
    const slash = path.lastIndexOf("/");
    const prefix = path.slice(0, slash + 1);
    const parent = resolvePath(prefix || ".");
    let names = [];
    if (parent === home) names = directories;
    else if (sectionAt(parent) && name === "cat") names = ["readme.txt"];
    completions = names
      .map(candidate => prefix + candidate)
      .filter(candidate => candidate.startsWith(path))
      .map(candidate => command + (longListing ? " -l " : " ") + candidate);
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
