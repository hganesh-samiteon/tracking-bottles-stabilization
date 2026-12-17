import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const testDir = path.join(root, "tests");
const declarationStart = /^\s*(?:test(?:\.(?:only|skip|fail|fixme))?|setup)\s*\(/;
const declarationArguments = /^\s*(?:test(?:\.(?:only|skip|fail|fixme))?|setup)\s*\(\s*(?:["'`]|[A-Za-z_$][\w$]*\.(?:title|name|role)\b)/;
const roles = ["SuperAdmin", "Branch Manager", "Admin", "Driver"];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute);
    else if (entry.name.endsWith(".ts")) processFile(absolute);
  }
}

function moduleFor(relative) {
  if (relative.startsWith("diagnostics/")) {
    const rawArea = relative.split("/")[1];
    const areaNames = { rbac: "RBAC", auth: "Authentication" };
    const area = areaNames[rawArea] ??
      rawArea.replace(/-/g, " ").replace(/\b\w/g, (character) => character.toUpperCase());
    return `${area} Diagnostics`;
  }
  if (relative.startsWith("assets/bulk-upload")) return "Asset Bulk Upload";
  if (relative.startsWith("assets/single-cylinder")) return "Single Cylinder";
  if (relative.startsWith("assets/pallet")) return "Pallet";
  if (relative.startsWith("assets/classification")) return "Asset Classification";
  if (relative.startsWith("assets/templates")) return "Asset Templates";
  if (relative.startsWith("assets/specifications")) return "Asset Specifications";
  if (relative.startsWith("assets/")) return "Assets";
  const segment = relative.split("/")[0];
  const names = {
    auth: "Authentication",
    rbac: "RBAC",
    setup: "Authentication Setup",
    smoke: "Smoke",
  };
  if (names[segment]) return names[segment];
  return segment.replace(/-/g, " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function roleDescription(relative, title, source) {
  const explicit = roles.find((role) => new RegExp(`\\b${role.replace(" ", "\\s+")}\\b`, "i").test(title));
  if (explicit) return explicit;
  const declaredRoles = [...new Set([...source.matchAll(/\b(?:role|userRole|executionRole)\s*:\s*["'`](SuperAdmin|Branch Manager|Admin|Driver)["'`]/g)]
    .map((match) => match[1]))];
  if (declaredRoles.length > 1) {
    return `Parameterized; each case uses the role stated by its scenario data (${declaredRoles.join(", ")})`;
  }
  if (declaredRoles.length === 1) return declaredRoles[0];
  if (/branch-manager/i.test(relative)) return "Branch Manager";
  if (/super.?admin/i.test(relative)) return "SuperAdmin";
  if (/driver/i.test(relative)) return "Driver";
  if (/admin-|\.authenticated\.spec\.ts$|^assets\//i.test(relative)) return "Admin";
  if (/auth\/login|smoke|examples|fixtures/i.test(relative)) return "Unauthenticated or framework scenario; see its Playwright project";
  return "Role assigned by the configured Playwright project; parameterized titles identify any scenario-specific role";
}

function testTitle(declarationText) {
  const match = declarationText.match(/^\s*(?:test(?:\.(?:only|skip|fail|fixme))?|setup)\s*\(\s*(["'`])([\s\S]*?)\1/);
  return match?.[2]?.replace(/\s+/g, " ").trim() ?? "the scenario identified by its generated Playwright title and case data";
}

function testId(title) {
  if (title.includes("${")) return "Each scenario's original ID appears in its generated title and source data";
  return title.match(/\b(?:[A-Z][A-Z0-9]*-){1,}[A-Z0-9]+-\d+(?:-\d+)?\b|\b[A-Z]{2,6}-[A-Z0-9]+-\d+\b|\b[A-Z]{2,6}-\d+(?:-\d+)?\b/)?.[0] ??
    "See the generated title or parameterized scenario data";
}

function objective(title) {
  if (title.includes("${")) {
    return "Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.";
  }
  const cleaned = title
    .replace(/\$\{[^}]+\}/g, "the current scenario value")
    .replace(/^(?:Admin|SuperAdmin|Branch Manager|Driver)\s*[-:]\s*/i, "")
    .replace(/\b[A-Z]{2,6}(?:-[A-Z0-9]+)+-\d+(?:-\d+)?\s*[-:]\s*/g, "")
    .trim();
  return `Verify ${cleaned || "the generated scenario"} using the explicit actions and assertions in this test.`;
}

function steps(title) {
  if (title.includes("${")) {
    return "Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.";
  }
  const cleaned = title
    .replace(/\$\{[^}]+\}/g, "the current scenario value")
    .replace(/^(?:Admin|SuperAdmin|Branch Manager|Driver)\s*[-:]\s*/i, "")
    .trim();
  return `Follow the ${cleaned || "scenario"} flow implemented below; parameterized cases apply their declared inputs and role-specific data.`;
}

function expectedResult(title, relative) {
  if (title.includes("${")) {
    return "Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.";
  }
  if (/diagnostic|inspect|discover|investigate/i.test(`${title} ${relative}`)) {
    return "The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.";
  }
  if (/payload/i.test(title)) {
    return "The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.";
  }
  if (/invalid|reject|missing|empty|unsupported|denied|boundary|maximum|minimum/i.test(title)) {
    return "The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.";
  }
  return "The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.";
}

function safety(relative, source) {
  if (relative.startsWith("assets/bulk-upload")) {
    return "Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.";
  }
  if (/protect\w*Requests|block\w*Mutation|mutation protection|route\(["'`].*(?:POST|PUT|PATCH|DELETE)|route\(\s*\*\*/i.test(source)) {
    return "Preserve the source's network mutation guard; captured or intercepted writes are not persisted.";
  }
  if (/auth\/login|setup\/|smoke|diagnostics\//i.test(relative)) {
    return "Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.";
  }
  return "Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.";
}

function makeComment(relative, title, source) {
  return [
    "/**",
    ` * Test ID: ${testId(title)}`,
    ` * Role: ${roleDescription(relative, title, source)}`,
    ` * Module: ${moduleFor(relative)}`,
    ` * Objective: ${objective(title)}`,
    ` * Steps: ${steps(title)}`,
    ` * Expected Result: ${expectedResult(title, relative)}`,
    ` * Data Safety: ${safety(relative, source)}`,
    " */",
  ];
}

function isGenericComment(lines, start, end) {
  const comment = lines.slice(start, end + 1).join("\n");
  return /Verify the behavior described by this test title|Execute the actions in the test body|The test assertions pass and the observed behavior matches|Reference only where explicitly identified|\* Module: (?:Rbac|Auth)\b/.test(comment);
}

function needsCommentRefresh(lines, start, end) {
  const comment = lines.slice(start, end + 1).join("\n");
  return isGenericComment(lines, start, end) ||
    /current scenario value|See the generated title/.test(comment);
}

function processFile(file) {
  const rawSource = fs.readFileSync(file, "utf8");
  const lineEnding = rawSource.includes("\r\n") ? "\r\n" : "\n";
  const source = rawSource.replaceAll("\r\n", "\n");
  const relative = path.relative(testDir, file).replaceAll("\\", "/");
  const lines = source.split("\n");
  const output = [];

  for (let index = 0; index < lines.length; index++) {
    const declarationText = lines.slice(index, Math.min(index + 8, lines.length)).join("\n");
    const isDeclaration = declarationStart.test(lines[index]) &&
      declarationArguments.test(declarationText);
    if (!isDeclaration) {
      if (/^\s*test\.(?:use|describe|beforeEach|afterEach|beforeAll|afterAll|setTimeout|info)(?:\.[A-Za-z]+)*\s*\(|^\s*test\.skip\s*\(/.test(lines[index])) {
        let commentEnd = index - 1;
        if (commentEnd >= 0 && lines[commentEnd].trim() === "*/") {
          let commentStart = commentEnd;
          while (commentStart >= 0 && !lines[commentStart].includes("/**")) commentStart--;
          if (commentStart >= 0 && isGenericComment(lines, commentStart, commentEnd)) {
            output.splice(output.length - (commentEnd - commentStart + 1));
          }
        }
      }
      output.push(lines[index]);
      continue;
    }

    let commentStart = index - 1;
    let commentEnd = -1;
    if (commentStart >= 0 && lines[commentStart].trim() === "*/") {
      commentEnd = commentStart;
      while (commentStart >= 0 && !lines[commentStart].includes("/**")) commentStart--;
      if (commentStart < 0) commentEnd = -1;
    }

    if (commentEnd < 0) {
      commentStart = -1;
      commentEnd = -1;
    }

    const title = testTitle(declarationText);
    const comment = makeComment(relative, title, source);
    if (commentStart >= 0 && needsCommentRefresh(lines, commentStart, commentEnd)) {
      output.splice(output.length - (commentEnd - commentStart + 1));
      output.push(...comment);
    } else if (commentStart < 0) {
      output.push(...comment);
    }
    output.push(lines[index]);
  }

  fs.writeFileSync(file, output.join(lineEnding));
}

walk(testDir);
