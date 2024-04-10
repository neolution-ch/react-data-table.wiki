const fs = require("fs");
const path = require("path");

function scanDirectory(directory, indent = "") {
  const files = fs.readdirSync(directory);

  let sidebar = "";

  for (const file of files) {
    if (file === "_Sidebar.md") {
      continue; // Skip the _Sidebar.md file
    }

    const filePath = path.join(directory, file);
    const stats = fs.statSync(filePath);

    if (stats.isDirectory()) {
      // Check if the directory or any of its parent directories are listed in the .gitignore file
      if (isIgnored(filePath)) {
        console.log(`Ignoring directory: ${filePath}`);
        continue;
      }

      const subdirectoryPath = path.join(directory, file);
      const subdirectoryIndent = `${indent}    `; // Add four spaces for indentation

      console.log(`Scanning directory: ${subdirectoryPath}`);
      sidebar += `${indent}- ${file}\n`;
      sidebar += scanDirectory(subdirectoryPath, subdirectoryIndent); // Recursively scan subdirectories

      console.log(`Finished scanning directory: ${subdirectoryPath}`);
    } else if (path.extname(file) === ".md") {
      // Check if the file or any of its parent directories are listed in the .gitignore file
      if (isIgnored(filePath)) {
        console.log(`Ignoring file: ${filePath}`);
        continue;
      }

      const fileName = path.basename(file, ".md"); // Extract the file name without the extension
      const relativePath = path.relative(directory, filePath);
      const link = encodeURIComponent(
        relativePath.replace(/\\/g, "/").replace(".md", "")
      ); // Replace backslashes, remove .md extension and encode URI component

      console.log(`Found Markdown file: ${filePath}`);
      sidebar += `${indent}- [${fileName}](${link})\n`;
    }
  }

  return sidebar;
}

// Function to check if a file or directory is ignored based on .gitignore rules
function isIgnored(path) {
  if (path.includes(".git")) return true;

  const gitIgnorePath = ".gitignore";
  if (fs.existsSync(gitIgnorePath)) {
    const gitIgnoreContent = fs.readFileSync(gitIgnorePath, "utf-8");
    const patterns = gitIgnoreContent
      .split("\n")
      .map((pattern) => pattern.trim())
      .filter((pattern) => pattern !== "");
    return patterns.some((pattern) => new RegExp(pattern).test(path));
  }
  return false;
}

// get all md files recursivley and check that they are unique, otherwise throw an error
function getFilesRecursively(directory) {
  const files = fs.readdirSync(directory);
  let allFiles = [];
  for (const file of files) {
    const filePath = path.join(directory, file);
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      allFiles = allFiles.concat(getFilesRecursively(filePath));
    } else if (path.extname(file) === ".md" && !isIgnored(filePath)) {
      allFiles.push(path.basename(file));
    }
  }

  return allFiles;
}

function checkForDuplicateFiles(files) {
  const uniqueFiles = new Set(files);
  if (uniqueFiles.size !== files.length) {
    const duplicates = files.filter(
      (file, index) => files.indexOf(file) !== index
    );

    console.warn(
      `Duplicate files found: ${duplicates.join(
        ", "
      )}. Please rename the files to make them unique.`
    );

    return false;
  }

  return true;
}

console.log("Starting sidebar generation...");

if (!checkForDuplicateFiles(getFilesRecursively(__dirname))) {
  process.exit(1);
}

// Start scanning the current directory
const currentDirectory = __dirname;
console.log(`Scanning directory: ${currentDirectory}`);
const sidebarContent = scanDirectory(currentDirectory);
console.log(`Finished scanning directory: ${currentDirectory}`);

// Write the sidebar content to _Sidebar.md, overwriting the file if it exists
const sidebarFilePath = path.join(currentDirectory, "_Sidebar.md");
fs.writeFileSync(sidebarFilePath, sidebarContent, { flag: "w" });
console.log(`Sidebar structure written to file: ${sidebarFilePath}`);
